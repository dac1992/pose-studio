import type { AIConfig } from '../../shared/aiConfig'

const TIMEOUT_MS = 30_000
const USER_AGENT = 'pose-studio/0.1'
const OPENCODE_SESSION = `ses_${crypto.randomUUID()}`

export class AIServiceError extends Error {
  status: number
  upstreamStatus?: number

  constructor(
    message: string,
    status = 502,
    upstreamStatus?: number,
  ) {
    super(message)
    this.status = status
    this.upstreamStatus = upstreamStatus
  }
}

type ChatMessage = { role: string; content: string }

function normalizeBaseUrl(baseUrl: string): string {
  return baseUrl.trim().replace(/\/+$/, '')
}

function authHeaders(config: AIConfig): Record<string, string> {
  return {
    Authorization: `Bearer ${config.apiKey}`,
    'Content-Type': 'application/json',
    'User-Agent': USER_AGENT,
    'x-opencode-session': OPENCODE_SESSION,
  }
}

function readErrorText(text: string, status: number): string {
  if (!text) {
    return `上游接口返回 ${status}`
  }
  try {
    const data = JSON.parse(text) as {
      error?: { message?: string } | string
    }
    if (typeof data.error === 'string') {
      return data.error
    }
    if (data.error?.message) {
      return data.error.message
    }
  } catch {
    // Fall through to raw text.
  }
  return text.slice(0, 300)
}

function isTimeout(error: unknown): boolean {
  return (
    error instanceof DOMException &&
    (error.name === 'TimeoutError' || error.name === 'AbortError')
  )
}

async function fetchJson(
  url: string,
  init: RequestInit,
  timeoutMs: number,
): Promise<unknown> {
  let response: Response
  try {
    response = await fetch(url, {
      ...init,
      signal: AbortSignal.timeout(timeoutMs),
    })
  } catch (error) {
    if (isTimeout(error)) {
      throw new AIServiceError('请求上游超时', 504)
    }
    throw new AIServiceError('无法连接上游接口', 502)
  }

  const text = await response.text()
  if (!response.ok) {
    throw new AIServiceError(
      readErrorText(text, response.status),
      response.status === 401 ? 401 : 502,
      response.status,
    )
  }

  try {
    return JSON.parse(text)
  } catch {
    throw new AIServiceError('上游返回的不是 JSON', 502)
  }
}

export async function listModels(
  config: AIConfig,
  timeoutMs = TIMEOUT_MS,
): Promise<string[]> {
  const data = (await fetchJson(
    `${normalizeBaseUrl(config.baseUrl)}/models`,
    { headers: authHeaders(config) },
    timeoutMs,
  )) as { data?: Array<{ id?: unknown }> }

  return (data.data ?? [])
    .map((model) => (typeof model.id === 'string' ? model.id : null))
    .filter((id): id is string => Boolean(id))
}

type ChatOptions = {
  deadline?: number
  timeoutMs?: number
  jsonMode?: boolean
}

async function requestChat(
  config: AIConfig,
  messages: ChatMessage[],
  timeoutMs: number,
  jsonMode: boolean,
): Promise<unknown> {
  const body: Record<string, unknown> = {
    model: config.model,
    messages,
    temperature: 0.3,
    max_tokens: 1600,
  }
  if (jsonMode) {
    body.response_format = { type: 'json_object' }
  }

  return fetchJson(
    `${normalizeBaseUrl(config.baseUrl)}/chat/completions`,
    {
      method: 'POST',
      headers: authHeaders(config),
      body: JSON.stringify(body),
    },
    timeoutMs,
  )
}

export async function chatCompletion(
  config: AIConfig,
  messages: ChatMessage[],
  options: ChatOptions = {},
): Promise<string> {
  const deadline =
    options.deadline ?? Date.now() + (options.timeoutMs ?? TIMEOUT_MS)
  const remaining = () => Math.max(0, deadline - Date.now())
  const preferJsonMode = options.jsonMode ?? true

  const run = (jsonMode: boolean) =>
    requestChat(
      config,
      messages,
      Math.max(1, remaining()),
      jsonMode,
    )

  let data: unknown
  if (preferJsonMode) {
    try {
      data = await run(true)
    } catch (error) {
      const upstreamStatus =
        error instanceof AIServiceError
          ? (error.upstreamStatus ?? error.status)
          : 0
      const canFallback =
        error instanceof AIServiceError &&
        upstreamStatus >= 400 &&
        upstreamStatus < 500 &&
        upstreamStatus !== 401
      if (!canFallback || remaining() <= 0) {
        throw error
      }
      data = await run(false)
    }
  } else {
    data = await run(false)
  }

  const content = (
    data as {
      choices?: Array<{ message?: { content?: unknown } }>
    }
  ).choices?.[0]?.message?.content
  if (typeof content !== 'string' || !content.trim()) {
    throw new AIServiceError('模型返回内容为空')
  }
  return content
}

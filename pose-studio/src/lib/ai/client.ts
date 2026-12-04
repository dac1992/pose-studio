import type { AIConfig } from '../../../shared/aiConfig'
import type { AIPose } from '../../../shared/poseSchema'

export type AITestResult = {
  ok: boolean
  message: string
  modelAvailable?: boolean
  models?: string[]
}

type ProxyResponse = {
  ok?: boolean
  message?: string
  error?: string
  modelAvailable?: boolean
  models?: string[]
  pose?: AIPose
}

async function readProxy(response: Response): Promise<ProxyResponse> {
  try {
    return (await response.json()) as ProxyResponse
  } catch {
    return { ok: false, error: `响应解析失败（${response.status}）` }
  }
}

const REQUEST_TIMEOUT_MS = 35_000

async function postJson(
  path: string,
  body: unknown,
): Promise<{ response: Response; data: ProxyResponse }> {
  const controller = new AbortController()
  const timer = window.setTimeout(
    () => controller.abort(),
    REQUEST_TIMEOUT_MS,
  )
  try {
    const response = await fetch(path, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      signal: controller.signal,
    })
    return { response, data: await readProxy(response) }
  } finally {
    window.clearTimeout(timer)
  }
}

export async function testAIConnection(
  config: AIConfig,
): Promise<AITestResult> {
  try {
    const { data } = await postJson('/api/ai/test', config)
    return {
      ok: Boolean(data.ok),
      message: data.message ?? data.error ?? '测试失败',
      modelAvailable: data.modelAvailable,
      models: data.models,
    }
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') {
      return { ok: false, message: '测试连接超时' }
    }
    return {
      ok: false,
      message: '无法连接本地代理，请确认 npm run dev 正在运行',
    }
  }
}

export async function requestAIPose(
  config: AIConfig,
  description: string,
): Promise<AIPose> {
  let result: { response: Response; data: ProxyResponse }
  try {
    result = await postJson('/api/ai/pose', { config, description })
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') {
      throw new Error('AI 生成超时')
    }
    throw new Error('无法连接本地代理，请确认 npm run dev 正在运行')
  }
  if (!result.response.ok || !result.data.ok || !result.data.pose) {
    throw new Error(result.data.error ?? 'AI 生成失败')
  }
  return result.data.pose
}

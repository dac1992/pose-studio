import { useEffect, useState } from 'react'
import type { AIConfig } from '../../../shared/aiConfig'
import { AIConfigSchema } from '../../../shared/aiConfig'
import {
  testAIConnection,
  type AITestResult,
} from '../../lib/ai/client'
import { useSettingsStore } from '../../store/useSettingsStore'

type ApiSettingsModalProps = {
  open: boolean
  onClose: () => void
}

const INPUT_CLASS =
  'mt-1 w-full rounded-md border border-white/10 bg-black/20 px-2.5 py-1.5 text-[11px] text-zinc-300 outline-none placeholder:text-zinc-600 focus:border-cyan-400/50'

const LABEL_CLASS =
  'mt-3 block text-[11px] text-zinc-500'

export function ApiSettingsModal({
  open,
  onClose,
}: ApiSettingsModalProps) {
  const config = useSettingsStore((state) => state.config)
  const setConfig = useSettingsStore((state) => state.setConfig)
  const [draft, setDraft] = useState<AIConfig>(config)
  const [showKey, setShowKey] = useState(false)
  const [testing, setTesting] = useState(false)
  const [testResult, setTestResult] =
    useState<AITestResult | null>(null)
  const [fieldError, setFieldError] = useState('')

  useEffect(() => {
    if (open) {
      setDraft(config)
      setShowKey(false)
      setTesting(false)
      setTestResult(null)
      setFieldError('')
    }
  }, [open, config])

  useEffect(() => {
    if (!open) {
      return
    }
    function handleKey(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        onClose()
      }
    }
    window.addEventListener('keydown', handleKey)
    return () => window.removeEventListener('keydown', handleKey)
  }, [open, onClose])

  if (!open) {
    return null
  }

  const hasDraft = Boolean(
    draft.baseUrl.trim() &&
      draft.apiKey.trim() &&
      draft.model.trim(),
  )

  async function handleTest() {
    const parsed = AIConfigSchema.safeParse({
      baseUrl: draft.baseUrl.trim(),
      apiKey: draft.apiKey.trim(),
      model: draft.model.trim(),
    })
    if (!parsed.success) {
      setFieldError(
        '请填写完整的 Base URL、API Key 和模型名，并确认 Base URL 是 http/https 地址',
      )
      return
    }
    setFieldError('')
    setTesting(true)
    setTestResult(null)
    const result = await testAIConnection(parsed.data)
    setTesting(false)
    setTestResult(result)
  }

  function handleSave() {
    const parsed = AIConfigSchema.safeParse({
      baseUrl: draft.baseUrl.trim(),
      apiKey: draft.apiKey.trim(),
      model: draft.model.trim(),
    })
    if (!parsed.success) {
      setFieldError(
        '请填写完整的 Base URL、API Key 和模型名，并确认 Base URL 是 http/https 地址',
      )
      return
    }
    setConfig(parsed.data)
    onClose()
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) {
          onClose()
        }
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="api-settings-title"
        className="w-full max-w-md rounded-lg border border-white/10 bg-[#141419] p-5 shadow-2xl"
      >
        <div className="flex items-center justify-between">
          <h2
            id="api-settings-title"
            className="text-sm font-semibold text-zinc-200"
          >
            API 设置
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="关闭设置"
            className="flex h-7 w-7 items-center justify-center rounded-md text-lg text-zinc-500 transition hover:bg-white/5 hover:text-zinc-200"
          >
            ×
          </button>
        </div>

        <label className={LABEL_CLASS}>
          Base URL
          <input
            value={draft.baseUrl}
            onChange={(event) =>
              setDraft((current) => ({
                ...current,
                baseUrl: event.target.value,
              }))
            }
            placeholder="https://opencode.ai/inference/go/openai/v1"
            aria-label="Base URL"
            spellCheck={false}
            className={INPUT_CLASS}
          />
        </label>

        <label className={LABEL_CLASS}>
          API Key
          <div className="mt-1 flex gap-1.5">
            <input
              type={showKey ? 'text' : 'password'}
              value={draft.apiKey}
              onChange={(event) =>
                setDraft((current) => ({
                  ...current,
                  apiKey: event.target.value,
                }))
              }
              placeholder="sk-..."
              aria-label="API Key"
              spellCheck={false}
              autoComplete="off"
              className={`${INPUT_CLASS} mt-0 min-w-0 flex-1 font-mono`}
            />
            <button
              type="button"
              onClick={() => setShowKey((value) => !value)}
              className="shrink-0 rounded-md border border-white/10 px-2 text-[10px] text-zinc-400 transition hover:bg-white/5"
            >
              {showKey ? '隐藏' : '显示'}
            </button>
          </div>
        </label>

        <label className={LABEL_CLASS}>
          模型名
          <input
            value={draft.model}
            onChange={(event) =>
              setDraft((current) => ({
                ...current,
                model: event.target.value,
              }))
            }
            placeholder="kimi-k3 / deepseek-chat / ..."
            aria-label="模型名"
            spellCheck={false}
            className={INPUT_CLASS}
          />
        </label>

        <p className="mt-3 rounded border border-white/5 bg-black/20 px-2.5 py-2 text-[10px] leading-relaxed text-zinc-500">
          OpenCode Go：Base URL 填 https://opencode.ai/inference/go/openai/v1，模型填 kimi-k3（或 /inference/go/v1/models 里的 ID），Key 填 Console 的 oc_sk_...。
          <br />
          支持其他 OpenAI 兼容接口（/chat/completions）；Key 只保存在本机浏览器，通过本地 Node 代理转发，不会写进前端源码或构建产物。
          <br />
          公开部署时必须改为服务端保存 Key，不能把配置留在浏览器里。
        </p>

        {fieldError ? (
          <p className="mt-2 text-[11px] text-rose-400" role="alert">
            {fieldError}
          </p>
        ) : null}

        {testResult ? (
          <p
            className={`mt-2 text-[11px] ${
              testResult.ok ? 'text-emerald-400' : 'text-rose-400'
            }`}
            role="status"
          >
            {testResult.message}
          </p>
        ) : null}
        {testResult?.models && testResult.models.length > 0 ? (
          <p className="mt-1 line-clamp-3 text-[10px] text-zinc-500">
            可用模型：{testResult.models.join(', ')}
          </p>
        ) : null}

        <div className="mt-4 flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-md border border-white/10 px-3 py-1.5 text-[11px] text-zinc-400 transition hover:bg-white/5"
          >
            取消
          </button>
          <button
            type="button"
            onClick={handleTest}
            disabled={!hasDraft || testing}
            className="rounded-md border border-cyan-400/30 px-3 py-1.5 text-[11px] text-cyan-300 transition hover:bg-cyan-400/10 disabled:cursor-not-allowed disabled:opacity-40"
          >
            {testing ? '测试中…' : '测试连接'}
          </button>
          <button
            type="button"
            onClick={handleSave}
            className="rounded-md bg-cyan-500 px-3 py-1.5 text-[11px] font-semibold text-zinc-950 transition hover:bg-cyan-400"
          >
            保存
          </button>
        </div>
      </div>
    </div>
  )
}

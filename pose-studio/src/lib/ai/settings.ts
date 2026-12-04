import type { AIConfig } from '../../../shared/aiConfig'

export function sanitizeAIConfig(value: unknown): AIConfig | null {
  if (typeof value !== 'object' || value === null) {
    return null
  }
  const raw = value as Record<string, unknown>
  return {
    baseUrl:
      typeof raw.baseUrl === 'string' ? raw.baseUrl.trim() : '',
    apiKey:
      typeof raw.apiKey === 'string' ? raw.apiKey.trim() : '',
    model:
      typeof raw.model === 'string' ? raw.model.trim() : '',
  }
}

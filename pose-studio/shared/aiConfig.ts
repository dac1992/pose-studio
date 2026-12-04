import { z } from 'zod'

export const AIConfigSchema = z.object({
  baseUrl: z.string().trim().min(1).url(),
  apiKey: z.string().trim().min(1),
  model: z.string().trim().min(1),
})

export type AIConfig = z.infer<typeof AIConfigSchema>

export const EMPTY_AI_CONFIG: AIConfig = {
  baseUrl: '',
  apiKey: '',
  model: '',
}

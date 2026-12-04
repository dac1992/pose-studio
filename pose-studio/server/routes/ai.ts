import { Router } from 'express'
import { z } from 'zod'
import { AIConfigSchema } from '../../shared/aiConfig'
import {
  AIServiceError,
  chatCompletion,
  listModels,
} from '../ai/client'
import {
  parsePoseFromContent,
  PoseParseError,
} from '../ai/parseResponse'
import { buildPoseMessages } from '../ai/prompt'

const PoseRequestSchema = z.object({
  config: AIConfigSchema,
  description: z.string().trim().min(1).max(500),
})

const TOTAL_BUDGET_MS = 30_000

export const aiRouter = Router()

aiRouter.post('/test', async (req, res, next) => {
  const parsed = AIConfigSchema.safeParse(req.body)
  if (!parsed.success) {
    res.status(400).json({
      ok: false,
      error: '请填写 Base URL、API Key 和模型名',
    })
    return
  }

  try {
    const models = await listModels(parsed.data)
    const modelAvailable = models.includes(parsed.data.model)
    res.json({
      ok: true,
      message: modelAvailable
        ? `连接成功，模型 ${parsed.data.model} 可用`
        : `连接成功，但模型列表中没有 ${parsed.data.model}`,
      modelAvailable,
      models: models.slice(0, 50),
    })
  } catch (error) {
    if (error instanceof AIServiceError && error.status === 401) {
      res.status(401).json({ ok: false, error: error.message })
      return
    }
    if (error instanceof AIServiceError) {
      try {
        await chatCompletion(
          parsed.data,
          [{ role: 'user', content: 'ping' }],
          {
            deadline: Date.now() + 15_000,
            jsonMode: false,
          },
        )
        res.json({
          ok: true,
          message: `连接成功，模型 ${parsed.data.model} 可用（/models 不可用，已用 chat 验证）`,
          modelAvailable: true,
        })
        return
      } catch (chatError) {
        if (
          chatError instanceof AIServiceError &&
          chatError.status === 401
        ) {
          res
            .status(401)
            .json({ ok: false, error: chatError.message })
          return
        }
        res.status(502).json({
          ok: false,
          error:
            chatError instanceof Error
              ? chatError.message
              : '上游连接失败',
        })
        return
      }
    }
    next(error)
  }
})

aiRouter.post('/pose', async (req, res, next) => {
  const parsed = PoseRequestSchema.safeParse(req.body)
  if (!parsed.success) {
    res.status(400).json({
      ok: false,
      error: '请求缺少配置或姿势描述',
    })
    return
  }

  const { config, description } = parsed.data
  const startedAt = Date.now()
  const deadline = startedAt + TOTAL_BUDGET_MS

  try {
    const first = await chatCompletion(
      config,
      buildPoseMessages(description),
      { deadline },
    )

    try {
      res.json({ ok: true, pose: parsePoseFromContent(first) })
      return
    } catch (parseError) {
      if (!(parseError instanceof PoseParseError)) {
        throw parseError
      }

      const retryMessages = [
        ...buildPoseMessages(description),
        { role: 'assistant', content: first },
        {
          role: 'user',
          content: `上一次输出无法解析：${parseError.message}。请只输出合法 JSON，不要任何解释。`,
        },
      ]
      const second = await chatCompletion(config, retryMessages, {
        deadline,
      })
      res.json({ ok: true, pose: parsePoseFromContent(second) })
    }
  } catch (error) {
    if (error instanceof PoseParseError) {
      res
        .status(422)
        .json({ ok: false, error: error.message })
      return
    }
    if (error instanceof AIServiceError) {
      res
        .status(error.status)
        .json({ ok: false, error: error.message })
      return
    }
    next(error)
  }
})

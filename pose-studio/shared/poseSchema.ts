import { z } from 'zod'
import type { GestureId } from './gestures'

const euler = z.array(z.number()).length(3)

export const AIPoseSchema = z.object({
  root: z
    .object({
      position: euler.optional(),
      rotation: euler.optional(),
    })
    .optional(),
  bones: z.record(z.string(), z.unknown()).optional(),
  gesture: z.string().optional(),
  fingers: z
    .object({
      LeftHand: z.string().optional(),
      RightHand: z.string().optional(),
    })
    .optional(),
})

export type AIRawPose = z.infer<typeof AIPoseSchema>

export type AIPose = {
  root?: {
    position?: [number, number, number]
    rotation?: [number, number, number]
  }
  bones: Record<string, [number, number, number]>
  gesture?: GestureId
  fingers?: {
    LeftHand?: GestureId
    RightHand?: GestureId
  }
}

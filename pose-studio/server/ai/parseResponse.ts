import { BONE_NAMES, normalizeBoneName } from '../../shared/boneAliases'
import { normalizeGesture } from '../../shared/gestures'
import { AIPoseSchema, type AIPose } from '../../shared/poseSchema'

const MAX_ABS_ANGLE = 180
const MAX_ABS_ROOT = 5

export class PoseParseError extends Error {}

function extractJson(content: string): unknown {
  const withoutFence = content
    .replace(/```(?:json)?/gi, '')
    .replace(/```/g, '')
    .trim()
  const start = withoutFence.indexOf('{')
  const end = withoutFence.lastIndexOf('}')
  if (start < 0 || end <= start) {
    throw new PoseParseError('模型返回中没有 JSON 对象')
  }
  const raw = withoutFence.slice(start, end + 1)
  try {
    return JSON.parse(raw)
  } catch {
    throw new PoseParseError('模型返回的 JSON 无法解析')
  }
}

function clamp(value: number, max: number): number {
  return Math.min(max, Math.max(-max, value))
}

function asEuler(value: unknown): [number, number, number] | null {
  if (!Array.isArray(value) || value.length !== 3) {
    return null
  }
  const values = value.map((item) =>
    typeof item === 'number' && Number.isFinite(item)
      ? clamp(item, MAX_ABS_ANGLE)
      : null,
  )
  if (values.some((item) => item === null)) {
    return null
  }
  return [
    values[0] as number,
    values[1] as number,
    values[2] as number,
  ]
}

function normalizeBones(input: unknown): {
  bones: AIPose['bones']
  ignored: string[]
} {
  if (typeof input !== 'object' || input === null) {
    return { bones: {}, ignored: [] }
  }
  const bones: AIPose['bones'] = {}
  const ignored: string[] = []
  for (const [rawName, rawEuler] of Object.entries(input)) {
    const euler = asEuler(rawEuler)
    const boneName = normalizeBoneName(rawName)
    if (!euler || !boneName || !BONE_NAMES.includes(boneName)) {
      ignored.push(rawName)
      continue
    }
    bones[boneName] = euler
  }
  return { bones, ignored }
}

function normalizeRoot(input: unknown): AIPose['root'] {
  if (typeof input !== 'object' || input === null) {
    return undefined
  }
  const raw = input as {
    position?: unknown
    rotation?: unknown
  }
  const root: NonNullable<AIPose['root']> = {}
  if (Array.isArray(raw.position) && raw.position.length === 3) {
    const values = raw.position.map((value) =>
      typeof value === 'number' && Number.isFinite(value)
        ? clamp(value, MAX_ABS_ROOT)
        : 0,
    )
    root.position = values as [number, number, number]
  }
  if (Array.isArray(raw.rotation) && raw.rotation.length === 3) {
    const values = raw.rotation.map((value) =>
      typeof value === 'number' && Number.isFinite(value)
        ? clamp(value, MAX_ABS_ANGLE)
        : 0,
    )
    root.rotation = values as [number, number, number]
  }
  return Object.keys(root).length > 0 ? root : undefined
}

function normalizeFingers(input: unknown): AIPose['fingers'] {
  if (typeof input !== 'object' || input === null) {
    return undefined
  }
  const fingers: NonNullable<AIPose['fingers']> = {}
  for (const [hand, rawValue] of Object.entries(input)) {
    if (hand !== 'LeftHand' && hand !== 'RightHand') {
      continue
    }
    const gesture = normalizeGesture(rawValue)
    if (gesture) {
      fingers[hand] = gesture
    }
  }
  return Object.keys(fingers).length > 0 ? fingers : undefined
}

export function parsePoseFromContent(content: string): AIPose {
  const json = extractJson(content)
  const result = AIPoseSchema.safeParse(json)
  if (!result.success) {
    throw new PoseParseError('模型返回的姿势结构不符合要求')
  }

  const { bones, ignored } = normalizeBones(result.data.bones ?? {})
  if (ignored.length > 0) {
    console.warn('[ai] ignored bones:', ignored.join(', '))
  }

  const pose: AIPose = { bones }
  const root = normalizeRoot(result.data.root)
  if (root) {
    pose.root = root
  }
  const gesture = normalizeGesture(result.data.gesture)
  if (gesture) {
    pose.gesture = gesture
  }
  const fingers = normalizeFingers(result.data.fingers)
  if (fingers) {
    pose.fingers = fingers
  }
  if (
    Object.keys(bones).length === 0 &&
    !pose.root &&
    !pose.gesture &&
    !pose.fingers
  ) {
    throw new PoseParseError('模型没有返回可用姿势')
  }
  return pose
}

import type { BoneRotations } from '../types/pose'
import type { GestureId } from '../../shared/gestures'

export type { GestureId }
export type HandSide = 'Left' | 'Right'
export type FingerKey = 'Thumb' | 'Index' | 'Middle' | 'Ring' | 'Pinky'

export type FingerCurls = Record<FingerKey, number>

export type FingerState = {
  curls: FingerCurls
  thumbSpread: number
}

export const FINGER_KEYS: FingerKey[] = [
  'Thumb',
  'Index',
  'Middle',
  'Ring',
  'Pinky',
]

export const FINGER_LABELS: Record<FingerKey, string> = {
  Thumb: '拇指',
  Index: '食指',
  Middle: '中指',
  Ring: '无名指',
  Pinky: '小指',
}

const BONE_PREFIX = 'mixamorig:'

const GESTURE_CURLS: Record<GestureId, FingerCurls> = {
  open: { Thumb: 0, Index: 0, Middle: 0, Ring: 0, Pinky: 0 },
  fist: { Thumb: 70, Index: 100, Middle: 100, Ring: 100, Pinky: 100 },
  half: { Thumb: 25, Index: 45, Middle: 45, Ring: 45, Pinky: 35 },
  thumbsUp: { Thumb: 0, Index: 100, Middle: 100, Ring: 100, Pinky: 100 },
  point: { Thumb: 100, Index: 0, Middle: 100, Ring: 100, Pinky: 100 },
  v: { Thumb: 100, Index: 0, Middle: 0, Ring: 100, Pinky: 100 },
}

export const GESTURES: Array<{
  id: GestureId
  label: string
  curls: FingerCurls
  thumbSpread: number
}> = [
  { id: 'open', label: '张开', curls: GESTURE_CURLS.open, thumbSpread: 0 },
  { id: 'fist', label: '握拳', curls: GESTURE_CURLS.fist, thumbSpread: 10 },
  { id: 'half', label: '半握', curls: GESTURE_CURLS.half, thumbSpread: 20 },
  { id: 'thumbsUp', label: '点赞', curls: GESTURE_CURLS.thumbsUp, thumbSpread: 70 },
  { id: 'point', label: '指人', curls: GESTURE_CURLS.point, thumbSpread: 20 },
  { id: 'v', label: 'V 字', curls: GESTURE_CURLS.v, thumbSpread: 20 },
]

export function fingerBoneNames(
  hand: HandSide,
  finger: FingerKey,
): [string, string, string] {
  return [
    `${BONE_PREFIX}${hand}Hand${finger}1`,
    `${BONE_PREFIX}${hand}Hand${finger}2`,
    `${BONE_PREFIX}${hand}Hand${finger}3`,
  ]
}

const SEGMENT_CURL: Record<FingerKey, [number, number, number]> = {
  Thumb: [30, 35, 25],
  Index: [50, 60, 40],
  Middle: [50, 60, 40],
  Ring: [50, 60, 40],
  Pinky: [50, 60, 40],
}

export function buildFingerRotations(
  hand: HandSide,
  state: FingerState,
): BoneRotations {
  const sign = hand === 'Left' ? 1 : -1
  const rotations: BoneRotations = {}

  for (const finger of FINGER_KEYS) {
    const curl = state.curls[finger] / 100
    const angles = SEGMENT_CURL[finger]
    const names = fingerBoneNames(hand, finger)

    names.forEach((boneName, index) => {
      const isThumbBase = finger === 'Thumb' && index === 0
      const thumbSpread = isThumbBase
        ? sign * (state.thumbSpread / 100) * 30
        : 0
      const thumbLift = isThumbBase
        ? -sign * (state.thumbSpread / 100) * 20
        : 0

      rotations[boneName] = {
        x: thumbLift,
        y: thumbSpread,
        z: -sign * angles[index] * curl,
      }
    })
  }

  return rotations
}

export function clampPercent(value: number): number {
  return Math.min(100, Math.max(0, value))
}

export function readFingerState(
  hand: HandSide,
  bones: BoneRotations,
): FingerState {
  const sign = hand === 'Left' ? 1 : -1
  const curls: FingerCurls = { Thumb: 0, Index: 0, Middle: 0, Ring: 0, Pinky: 0 }

  for (const finger of FINGER_KEYS) {
    const firstBone = fingerBoneNames(hand, finger)[0]
    const z = bones[firstBone]?.z ?? 0
    const angle = SEGMENT_CURL[finger][0]
    curls[finger] = clampPercent(Math.round(((-sign * z) / angle) * 100))
  }

  const thumbBone = fingerBoneNames(hand, 'Thumb')[0]
  const thumbY = bones[thumbBone]?.y ?? 0
  const thumbSpread = clampPercent(
    Math.round(((sign * thumbY) / 30) * 100),
  )

  return { curls, thumbSpread }
}

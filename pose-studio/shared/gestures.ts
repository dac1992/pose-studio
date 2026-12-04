export const GESTURE_IDS = [
  'open',
  'fist',
  'half',
  'thumbsUp',
  'point',
  'v',
] as const

export type GestureId = (typeof GESTURE_IDS)[number]

export const GESTURE_LABELS: Record<GestureId, string> = {
  open: '张开',
  fist: '握拳',
  half: '半握',
  thumbsUp: '点赞',
  point: '指人',
  v: 'V字',
}

const ALIASES: Record<string, GestureId> = {
  open: 'open',
  张开: 'open',
  relax: 'open',
  relaxed: 'open',
  fist: 'fist',
  握拳: 'fist',
  half: 'half',
  半握: 'half',
  thumbsup: 'thumbsUp',
  点赞: 'thumbsUp',
  point: 'point',
  指人: 'point',
  v: 'v',
  v字: 'v',
  victory: 'v',
  vsign: 'v',
}

export function normalizeGesture(raw: unknown): GestureId | null {
  if (typeof raw !== 'string') {
    return null
  }
  const key = raw
    .trim()
    .toLowerCase()
    .replace(/[\s_-]/g, '')
  return ALIASES[key] ?? null
}

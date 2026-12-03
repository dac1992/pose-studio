import type { BoneRotations, PoseSnapshot, RootOffset } from '../types/pose'

export const MAX_HISTORY = 20

export type PoseHistoryState = {
  bones: BoneRotations
  rootOffset: RootOffset
  past: PoseSnapshot[]
  future: PoseSnapshot[]
  transaction: PoseSnapshot | null
}

export function cloneBones(bones: BoneRotations): BoneRotations {
  const clone: BoneRotations = {}
  for (const [name, rotation] of Object.entries(bones)) {
    clone[name] = { ...rotation }
  }
  return clone
}

export function snapshotOf(state: PoseHistoryState): PoseSnapshot {
  return {
    bones: state.bones,
    rootOffset: [...state.rootOffset],
  }
}

export function snapshotsEqual(
  first: PoseSnapshot,
  second: PoseSnapshot,
): boolean {
  if (
    first.rootOffset[0] !== second.rootOffset[0] ||
    first.rootOffset[1] !== second.rootOffset[1] ||
    first.rootOffset[2] !== second.rootOffset[2]
  ) {
    return false
  }

  const firstEntries = Object.entries(first.bones)
  if (firstEntries.length !== Object.keys(second.bones).length) {
    return false
  }

  for (const [name, rotation] of firstEntries) {
    const other = second.bones[name]
    if (
      !other ||
      rotation.x !== other.x ||
      rotation.y !== other.y ||
      rotation.z !== other.z
    ) {
      return false
    }
  }

  return true
}

export function pushPast(
  past: PoseSnapshot[],
  snapshot: PoseSnapshot,
): PoseSnapshot[] {
  return [...past, snapshot].slice(-MAX_HISTORY)
}

export function clampRotation(value: number): number {
  return Math.round(Math.min(180, Math.max(-180, value)))
}

export function clampRawRotation(value: number): number {
  return Math.min(180, Math.max(-180, value))
}

export function clampRoot(value: number): number {
  return Math.min(5, Math.max(-5, value))
}

export function applyChange(
  state: PoseHistoryState,
  bones: BoneRotations,
  rootOffset: RootOffset,
): Partial<PoseHistoryState> {
  if (state.transaction) {
    return { bones, rootOffset, future: [] }
  }

  return {
    bones,
    rootOffset,
    past: pushPast(state.past, snapshotOf(state)),
    future: [],
  }
}

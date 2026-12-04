import type {
  CharacterPresetId,
} from '../types/character'
import type {
  BoneRotations,
  PoseSnapshot,
  RootOffset,
} from '../types/pose'
import { CHARACTER_PRESETS } from '../three/character/presets'

const PRESET_IDS: CharacterPresetId[] = [
  'male',
  'female',
  'old',
  'child',
]
const HEX_COLOR = /^#[0-9a-fA-F]{6}$/
const BONE_NAME = /^mixamorig:[A-Za-z0-9_]+$/
const MAX_NAME_LENGTH = 40

export type SavedPose = {
  id: string
  name: string
  sourcePresetId: CharacterPresetId
  bones: BoneRotations
  rootOffset: RootOffset
  createdAt: number
  updatedAt: number
}

export type StoredCharacter = {
  presetId: CharacterPresetId
  colors: Record<CharacterPresetId, string>
  showFaceMarker: boolean
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function clampNumber(
  value: unknown,
  min: number,
  max: number,
): number | null {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    return null
  }
  return Math.min(max, Math.max(min, value))
}

function isPresetId(value: unknown): value is CharacterPresetId {
  return (
    typeof value === 'string' &&
    (PRESET_IDS as string[]).includes(value)
  )
}

function isTimestamp(value: unknown): value is number {
  return (
    typeof value === 'number' &&
    Number.isFinite(value) &&
    value > 0
  )
}

function sanitizeBones(value: unknown): BoneRotations | null {
  if (!isRecord(value)) {
    return null
  }
  const bones: BoneRotations = {}
  for (const [name, raw] of Object.entries(value)) {
    if (!BONE_NAME.test(name) || !isRecord(raw)) {
      continue
    }
    const x = clampNumber(raw.x, -180, 180)
    const y = clampNumber(raw.y, -180, 180)
    const z = clampNumber(raw.z, -180, 180)
    if (x === null || y === null || z === null) {
      continue
    }
    bones[name] = { x, y, z }
  }
  return Object.keys(bones).length > 0 ? bones : null
}

function sanitizeRootOffset(value: unknown): RootOffset | null {
  if (!Array.isArray(value) || value.length !== 3) {
    return null
  }
  const x = clampNumber(value[0], -5, 5)
  const y = clampNumber(value[1], -5, 5)
  const z = clampNumber(value[2], -5, 5)
  if (x === null || y === null || z === null) {
    return null
  }
  return [x, y, z]
}

export function sanitizePose(value: unknown): PoseSnapshot | null {
  if (!isRecord(value)) {
    return null
  }
  const bones = sanitizeBones(value.bones)
  const rootOffset = sanitizeRootOffset(value.rootOffset)
  if (!bones || !rootOffset) {
    return null
  }
  return { bones, rootOffset }
}

export function sanitizeSavedPose(value: unknown): SavedPose | null {
  if (!isRecord(value)) {
    return null
  }
  const id =
    typeof value.id === 'string' &&
    value.id.length > 0 &&
    value.id.length <= 64
      ? value.id
      : null
  const name =
    typeof value.name === 'string'
      ? value.name.trim().slice(0, MAX_NAME_LENGTH)
      : ''
  const sourcePresetId = isPresetId(value.sourcePresetId)
    ? value.sourcePresetId
    : null
  const pose = sanitizePose(value)
  const createdAt = isTimestamp(value.createdAt)
    ? value.createdAt
    : null
  const updatedAt = isTimestamp(value.updatedAt)
    ? value.updatedAt
    : null

  if (
    !id ||
    !name ||
    !sourcePresetId ||
    !pose ||
    createdAt === null ||
    updatedAt === null
  ) {
    return null
  }

  return {
    id,
    name,
    sourcePresetId,
    bones: pose.bones,
    rootOffset: pose.rootOffset,
    createdAt,
    updatedAt,
  }
}

export function sanitizeSavedPoseList(value: unknown): SavedPose[] | null {
  if (!Array.isArray(value)) {
    return null
  }
  const seen = new Set<string>()
  const poses: SavedPose[] = []
  for (const entry of value) {
    const pose = sanitizeSavedPose(entry)
    if (pose && !seen.has(pose.id)) {
      seen.add(pose.id)
      poses.push(pose)
    }
  }
  return poses
}

export function sanitizeStoredCharacter(
  value: unknown,
): StoredCharacter | null {
  if (!isRecord(value) || !isRecord(value.colors)) {
    return null
  }
  if (!isPresetId(value.presetId)) {
    return null
  }
  if (typeof value.showFaceMarker !== 'boolean') {
    return null
  }

  const colors = {} as Record<CharacterPresetId, string>
  for (const presetId of PRESET_IDS) {
    const color = value.colors[presetId]
    if (typeof color !== 'string' || !HEX_COLOR.test(color)) {
      return null
    }
    colors[presetId] = color.toLowerCase()
  }

  return {
    presetId: value.presetId,
    colors,
    showFaceMarker: value.showFaceMarker,
  }
}

export function cloneBones(bones: BoneRotations): BoneRotations {
  const clone: BoneRotations = {}
  for (const [name, rotation] of Object.entries(bones)) {
    clone[name] = { ...rotation }
  }
  return clone
}

function cloneRootOffset(rootOffset: RootOffset): RootOffset {
  return [rootOffset[0], rootOffset[1], rootOffset[2]]
}

export function scalePoseToPreset(
  pose: PoseSnapshot,
  sourcePresetId: CharacterPresetId,
  targetPresetId: CharacterPresetId,
): PoseSnapshot {
  const source = CHARACTER_PRESETS[sourcePresetId]
  const target = CHARACTER_PRESETS[targetPresetId]
  const ratio = target.height / source.height

  return {
    bones: cloneBones(pose.bones),
    rootOffset: [
      pose.rootOffset[0] * ratio,
      pose.rootOffset[1] * ratio,
      pose.rootOffset[2] * ratio,
    ],
  }
}

export function createSavedPose(
  name: string,
  pose: PoseSnapshot,
  sourcePresetId: CharacterPresetId,
  now: number = Date.now(),
): SavedPose {
  return {
    id: createId(),
    name: name.trim().slice(0, MAX_NAME_LENGTH),
    sourcePresetId,
    bones: cloneBones(pose.bones),
    rootOffset: cloneRootOffset(pose.rootOffset),
    createdAt: now,
    updatedAt: now,
  }
}

export function createId(): string {
  if (
    typeof crypto !== 'undefined' &&
    typeof crypto.randomUUID === 'function'
  ) {
    return crypto.randomUUID()
  }
  return `pose-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
}

export const BONE_PREFIX = 'mixamorig:'

const CORE_BONES = ['Hips', 'Spine', 'Spine1', 'Spine2', 'Neck', 'Head']

const LIMB_BONES = [
  'Shoulder',
  'Arm',
  'ForeArm',
  'Hand',
  'UpLeg',
  'Leg',
  'Foot',
  'ToeBase',
]

const FINGER_BONES = ['Thumb', 'Index', 'Middle', 'Ring', 'Pinky']

const SIDES = ['Left', 'Right']

export const BONE_NAMES: string[] = [
  ...CORE_BONES.map((name) => `${BONE_PREFIX}${name}`),
  ...SIDES.flatMap((side) =>
    LIMB_BONES.map((name) => `${BONE_PREFIX}${side}${name}`),
  ),
  ...SIDES.flatMap((side) =>
    FINGER_BONES.flatMap((finger) =>
      [1, 2, 3].map(
        (segment) =>
          `${BONE_PREFIX}${side}Hand${finger}${segment}`,
      ),
    ),
  ),
]

export const BONE_NAME_SET = new Set(BONE_NAMES)

const LIMB_ALIASES: Record<string, string> = {
  shoulder: 'Shoulder',
  clavicle: 'Shoulder',
  upperarm: 'Arm',
  arm: 'Arm',
  lowerarm: 'ForeArm',
  forearm: 'ForeArm',
  elbow: 'ForeArm',
  hand: 'Hand',
  wrist: 'Hand',
  upleg: 'UpLeg',
  upperleg: 'UpLeg',
  thigh: 'UpLeg',
  leg: 'Leg',
  lowerleg: 'Leg',
  calf: 'Leg',
  knee: 'Leg',
  foot: 'Foot',
  ankle: 'Foot',
  toebase: 'ToeBase',
  toe: 'ToeBase',
}

const FINGER_ALIASES: Record<string, string> = {
  thumb: 'Thumb',
  index: 'Index',
  middle: 'Middle',
  ring: 'Ring',
  pinky: 'Pinky',
  little: 'Pinky',
}

function normalizeKey(raw: string): string {
  return raw.toLowerCase().replace(/[^a-z0-9]/g, '')
}

export function normalizeBoneName(raw: string): string | null {
  const trimmed = raw.trim()
  if (!trimmed) {
    return null
  }

  const withoutPrefix = trimmed.startsWith(BONE_PREFIX)
    ? trimmed.slice(BONE_PREFIX.length)
    : trimmed
  const direct = `${BONE_PREFIX}${withoutPrefix}`
  if (BONE_NAME_SET.has(direct)) {
    return direct
  }

  const key = normalizeKey(withoutPrefix)
  if (!key) {
    return null
  }

  const sideMatch = /^(left|right)(.*)$/.exec(key)
  if (!sideMatch) {
    return null
  }
  const side = sideMatch[1] === 'left' ? 'Left' : 'Right'
  const rest = sideMatch[2]

  const limb = LIMB_ALIASES[rest]
  if (limb) {
    return `${BONE_PREFIX}${side}${limb}`
  }

  const fingerMatch =
    /^(hand)?(thumb|index|middle|ring|pinky|little)(?:0?([123]))?$/.exec(
      rest,
    )
  if (fingerMatch) {
    const finger = FINGER_ALIASES[fingerMatch[2]]
    const segment = fingerMatch[3] ?? '1'
    return `${BONE_PREFIX}${side}Hand${finger}${segment}`
  }

  return null
}

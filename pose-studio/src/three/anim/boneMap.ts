import type { BoneNameMap } from './types'

const CORE_MAP: BoneNameMap = {
  'mixamorig:Hips': 'pelvis',
  'mixamorig:Spine': 'spine_01',
  'mixamorig:Spine1': 'spine_02',
  'mixamorig:Spine2': 'spine_03',
  'mixamorig:Neck': 'neck_01',
  'mixamorig:Head': 'Head',
}

const SIDES = [
  { target: 'Left', source: 'l' },
  { target: 'Right', source: 'r' },
] as const

const LIMB_MAP = [
  { target: 'Shoulder', source: 'clavicle' },
  { target: 'Arm', source: 'upperarm' },
  { target: 'ForeArm', source: 'lowerarm' },
  { target: 'Hand', source: 'hand' },
  { target: 'UpLeg', source: 'thigh' },
  { target: 'Leg', source: 'calf' },
  { target: 'Foot', source: 'foot' },
  { target: 'ToeBase', source: 'ball' },
] as const

const FINGERS = [
  { target: 'Thumb', source: 'thumb' },
  { target: 'Index', source: 'index' },
  { target: 'Middle', source: 'middle' },
  { target: 'Ring', source: 'ring' },
  { target: 'Pinky', source: 'pinky' },
] as const

export const HIP_SOURCE_BONE = 'pelvis'

export const ANIMATION_BONE_MAP: BoneNameMap = { ...CORE_MAP }

for (const side of SIDES) {
  for (const limb of LIMB_MAP) {
    ANIMATION_BONE_MAP[`mixamorig:${side.target}${limb.target}`] =
      `${limb.source}_${side.source}`
  }

  for (const finger of FINGERS) {
    for (const segment of [1, 2, 3]) {
      ANIMATION_BONE_MAP[
        `mixamorig:${side.target}Hand${finger.target}${segment}`
      ] = `${finger.source}_0${segment}_${side.source}`
    }
  }
}

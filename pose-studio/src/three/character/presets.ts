import type { CharacterPreset, CharacterPresetId, RigDimensions } from '../../types/character'

export const CHARACTER_PRESETS: Record<CharacterPresetId, CharacterPreset> = {
  male: {
    id: 'male',
    label: '男',
    color: '#2F6BFF',
    height: 1.8,
    headRatio: 7.5,
    shoulderFactor: 1.1,
    hipFactor: 1,
    build: 1,
    hunchDeg: 0,
  },
  female: {
    id: 'female',
    label: '女',
    color: '#E5484D',
    height: 1.68,
    headRatio: 7.5,
    shoulderFactor: 0.9,
    hipFactor: 1.12,
    build: 0.95,
    hunchDeg: 0,
  },
  old: {
    id: 'old',
    label: '老',
    color: '#8B5A2B',
    height: 1.72,
    headRatio: 7.5,
    shoulderFactor: 1,
    hipFactor: 1,
    build: 1,
    hunchDeg: 8,
  },
  child: {
    id: 'child',
    label: '少',
    color: '#30A46C',
    height: 1.2,
    headRatio: 5.5,
    shoulderFactor: 0.85,
    hipFactor: 0.95,
    build: 0.8,
    hunchDeg: 0,
  },
}

export const CHARACTER_PRESET_LIST = Object.values(CHARACTER_PRESETS)

export const DEFAULT_PRESET_ID: CharacterPresetId = 'male'

export function computeDimensions(preset: CharacterPreset): RigDimensions {
  const { height, headRatio, shoulderFactor, hipFactor, build } = preset

  const headRadius = height / headRatio / 2
  const headCenterY = height - headRadius * 1.05
  const headBottomY = headCenterY - headRadius * 1.05
  const neckLength = height * 0.035
  const neckBaseY = headBottomY - neckLength

  const pelvisY = height * 0.53
  const shoulderY = height * 0.8
  const spineY = pelvisY + height * 0.07
  const spine1Y = spineY + height * 0.075
  const spine2Y = spine1Y + height * 0.075

  const shoulderHalf = height * 0.115 * shoulderFactor
  const hipHalf = height * 0.055 * hipFactor
  const hipJointY = pelvisY - height * 0.01

  const upperArm = height * 0.17
  const forearm = height * 0.15
  const handLength = height * 0.055
  const upperLeg = height * 0.245
  const footHeight = height * 0.03
  const ankleY = footHeight * 0.9
  const lowerLeg = hipJointY - upperLeg - ankleY
  const footLength = height * 0.14
  const fingerLength = height * 0.05

  return {
    height,
    headRadius,
    headCenterY,
    neckLength,
    neckBaseY,
    pelvisY,
    shoulderY,
    spineY,
    spine1Y,
    spine2Y,
    shoulderHalf,
    hipHalf,
    hipJointY,
    upperArm,
    forearm,
    handLength,
    upperLeg,
    lowerLeg,
    ankleY,
    footLength,
    fingerLength,
    armRadius: height * 0.023 * build,
    legRadius: height * 0.03 * build,
    torsoRadius: shoulderHalf * 0.62,
    hipRadius: hipHalf * 1.35,
  }
}

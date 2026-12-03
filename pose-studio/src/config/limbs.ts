import type { LimbId } from '../types/pose'

export type LimbDefinition = {
  id: LimbId
  label: string
  upper: string
  lower: string
  tip: string
  poleBase: [number, number, number]
  color: string
}

const PREFIX = 'mixamorig:'

export const LIMBS: Record<LimbId, LimbDefinition> = {
  leftArm: {
    id: 'leftArm',
    label: '左肘',
    upper: `${PREFIX}LeftArm`,
    lower: `${PREFIX}LeftForeArm`,
    tip: `${PREFIX}LeftHand`,
    poleBase: [0.4, 0, -1],
    color: '#22d3ee',
  },
  rightArm: {
    id: 'rightArm',
    label: '右肘',
    upper: `${PREFIX}RightArm`,
    lower: `${PREFIX}RightForeArm`,
    tip: `${PREFIX}RightHand`,
    poleBase: [-0.4, 0, -1],
    color: '#22d3ee',
  },
  leftLeg: {
    id: 'leftLeg',
    label: '左膝',
    upper: `${PREFIX}LeftUpLeg`,
    lower: `${PREFIX}LeftLeg`,
    tip: `${PREFIX}LeftFoot`,
    poleBase: [0.1, 0, 1],
    color: '#f59e0b',
  },
  rightLeg: {
    id: 'rightLeg',
    label: '右膝',
    upper: `${PREFIX}RightUpLeg`,
    lower: `${PREFIX}RightLeg`,
    tip: `${PREFIX}RightFoot`,
    poleBase: [-0.1, 0, 1],
    color: '#f59e0b',
  },
}

export const LIMB_LIST = Object.values(LIMBS)

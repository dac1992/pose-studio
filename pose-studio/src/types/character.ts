import type { Group, Skeleton, SkinnedMesh } from 'three'
import type { BoneRotations, RootOffset } from './pose'

export type CharacterPresetId = 'male' | 'female' | 'old' | 'child'

export type CharacterPreset = {
  id: CharacterPresetId
  label: string
  color: string
  height: number
  headRatio: number
  shoulderFactor: number
  hipFactor: number
  build: number
  hunchDeg: number
}

export type RigDimensions = {
  height: number
  headRadius: number
  headCenterY: number
  neckLength: number
  neckBaseY: number
  pelvisY: number
  shoulderY: number
  spineY: number
  spine1Y: number
  spine2Y: number
  shoulderHalf: number
  hipHalf: number
  hipJointY: number
  upperArm: number
  forearm: number
  handLength: number
  upperLeg: number
  lowerLeg: number
  ankleY: number
  footLength: number
  fingerLength: number
  armRadius: number
  legRadius: number
  torsoRadius: number
  hipRadius: number
}

export type CharacterObject = {
  root: Group
  body: SkinnedMesh
  skeleton: Skeleton
  presetId: CharacterPresetId
  color: string
  defaultPose: BoneRotations
  defaultRootPosition: RootOffset
  setColor: (color: string) => void
  setFaceMarkerVisible: (visible: boolean) => void
  getLowestFootY: () => number
  getLowestBodyY: () => number
  dispose: () => void
}

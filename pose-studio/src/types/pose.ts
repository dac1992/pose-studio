export type EulerDegrees = {
  x: number
  y: number
  z: number
}

export type RotationAxis = 'x' | 'y' | 'z'

export type BoneRotations = Record<string, EulerDegrees>

export type RootOffset = [number, number, number]

export type PoseSnapshot = {
  bones: BoneRotations
  rootOffset: RootOffset
}

export type LimbId = 'leftArm' | 'rightArm' | 'leftLeg' | 'rightLeg'

export type PoleAngles = Record<LimbId, number>

export type GroundMode = 'feet' | 'body'

/**
 * The pose store keeps Euler degrees as the canonical representation.
 * IK, animation and AI code must convert at the boundary and write back
 * through the pose store actions.
 */
export const ZERO_ROTATION: EulerDegrees = { x: 0, y: 0, z: 0 }

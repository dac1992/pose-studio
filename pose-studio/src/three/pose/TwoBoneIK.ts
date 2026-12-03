import { Euler, MathUtils, Quaternion, Vector3 } from 'three'
import type { CharacterObject } from '../../types/character'
import type { BoneRotations, LimbId } from '../../types/pose'
import { LIMBS } from '../../config/limbs'

export type IKSolution = {
  rotations: BoneRotations
  target: Vector3
}

const EPSILON = 1e-4
const MIN_REACH_MARGIN = 0.001

function toDegrees(euler: Euler) {
  return {
    x: MathUtils.radToDeg(euler.x),
    y: MathUtils.radToDeg(euler.y),
    z: MathUtils.radToDeg(euler.z),
  }
}

export function getLimbTipPosition(
  character: CharacterObject,
  limb: LimbId,
): Vector3 | null {
  const tip = character.skeleton.bones.find(
    (bone) => bone.name === LIMBS[limb].tip,
  )
  return tip ? tip.getWorldPosition(new Vector3()) : null
}

export function solveTwoBoneIK(
  character: CharacterObject,
  limb: LimbId,
  targetWorld: Vector3,
  poleAngleDegrees: number,
): IKSolution | null {
  const definition = LIMBS[limb]
  const upper = character.skeleton.bones.find(
    (bone) => bone.name === definition.upper,
  )
  const lower = character.skeleton.bones.find(
    (bone) => bone.name === definition.lower,
  )
  const tip = character.skeleton.bones.find(
    (bone) => bone.name === definition.tip,
  )

  if (!upper || !lower || !tip) {
    return null
  }

  const upperLength = lower.position.length()
  const lowerLength = tip.position.length()
  if (upperLength < EPSILON || lowerLength < EPSILON) {
    return null
  }

  const root = upper.getWorldPosition(new Vector3())
  const toTarget = targetWorld.clone().sub(root)
  const distance = toTarget.length()
  if (distance < EPSILON) {
    return null
  }

  const axis = toTarget.clone().normalize()
  const minReach = Math.abs(upperLength - lowerLength) + MIN_REACH_MARGIN
  const maxReach = upperLength + lowerLength - MIN_REACH_MARGIN
  const clampedDistance = Math.min(maxReach, Math.max(minReach, distance))
  const clampedTarget = root.clone().addScaledVector(axis, clampedDistance)

  const pole = new Vector3(...definition.poleBase)
    .applyAxisAngle(axis, MathUtils.degToRad(poleAngleDegrees))
  pole.addScaledVector(axis, -pole.dot(axis))
  if (pole.lengthSq() < 1e-6) {
    pole.set(0, 0, 1).addScaledVector(axis, -axis.z)
  }
  pole.normalize()

  const along = (clampedDistance * clampedDistance + upperLength * upperLength - lowerLength * lowerLength) / (2 * clampedDistance)
  const height = Math.sqrt(Math.max(upperLength * upperLength - along * along, 0))
  const elbow = root
    .clone()
    .addScaledVector(axis, along)
    .addScaledVector(pole, height)

  const parentQuaternion = upper.parent
    ? upper.parent.getWorldQuaternion(new Quaternion())
    : new Quaternion()

  const restUpperDirection = lower.position.clone().normalize()
  const desiredUpperWorld = elbow.clone().sub(root).normalize()
  const desiredUpperParent = desiredUpperWorld.applyQuaternion(
    parentQuaternion.clone().invert(),
  )
  const upperQuaternion = new Quaternion().setFromUnitVectors(
    restUpperDirection,
    desiredUpperParent,
  )

  const upperWorldQuaternion = parentQuaternion.clone().multiply(upperQuaternion)
  const restLowerDirection = tip.position.clone().normalize()
  const desiredLowerWorld = clampedTarget.clone().sub(elbow).normalize()
  const desiredLowerUpper = desiredLowerWorld.applyQuaternion(
    upperWorldQuaternion.clone().invert(),
  )
  const lowerQuaternion = new Quaternion().setFromUnitVectors(
    restLowerDirection,
    desiredLowerUpper,
  )

  return {
    rotations: {
      [definition.upper]: toDegrees(
        new Euler().setFromQuaternion(upperQuaternion, 'XYZ'),
      ),
      [definition.lower]: toDegrees(
        new Euler().setFromQuaternion(lowerQuaternion, 'XYZ'),
      ),
    },
    target: clampedTarget,
  }
}

import { MathUtils } from 'three'
import type { CharacterObject } from '../../types/character'
import type { BoneRotations, RootOffset } from '../../types/pose'

export function applyPoseToCharacter(
  character: CharacterObject,
  bones: BoneRotations,
  rootOffset: RootOffset,
): void {
  for (const bone of character.skeleton.bones) {
    const rotation = bones[bone.name] ?? character.defaultPose[bone.name]
    if (!rotation) {
      continue
    }
    bone.rotation.set(
      MathUtils.degToRad(rotation.x),
      MathUtils.degToRad(rotation.y),
      MathUtils.degToRad(rotation.z),
    )
  }

  const hips = character.skeleton.bones.find((bone) =>
    bone.name.endsWith(':Hips'),
  )
  if (hips) {
    hips.position.set(
      character.defaultRootPosition[0] + rootOffset[0],
      character.defaultRootPosition[1] + rootOffset[1],
      character.defaultRootPosition[2] + rootOffset[2],
    )
  }

  character.root.updateMatrixWorld(true)
}

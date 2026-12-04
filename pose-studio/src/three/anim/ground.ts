import type { CharacterObject } from '../../types/character'

const HIPS_SUFFIX = ':Hips'
const GROUND_EPSILON = 0.0005

export function applyGroundCorrection(character: CharacterObject): void {
  character.root.updateMatrixWorld(true)
  const lowest = character.getLowestFootY()
  if (!Number.isFinite(lowest) || lowest >= -GROUND_EPSILON) {
    return
  }

  const hips = character.skeleton.bones.find((bone) =>
    bone.name.endsWith(HIPS_SUFFIX),
  )
  if (!hips) {
    return
  }

  hips.position.y -= lowest
  character.root.updateMatrixWorld(true)
}

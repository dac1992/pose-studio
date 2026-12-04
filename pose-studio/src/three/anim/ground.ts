import type { CharacterObject } from '../../types/character'
import type { GroundMode } from '../../types/pose'

const HIPS_SUFFIX = ':Hips'
const GROUND_EPSILON = 0.0005

export function applyGroundCorrection(
  character: CharacterObject,
  mode: GroundMode = 'feet',
): void {
  character.root.updateMatrixWorld(true)
  const lowest =
    mode === 'body'
      ? character.getLowestBodyY()
      : character.getLowestFootY()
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

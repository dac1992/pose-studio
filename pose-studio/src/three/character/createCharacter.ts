import type { CharacterObject, CharacterPresetId } from '../../types/character'
import { buildSkeleton } from './buildSkeleton'
import { buildCharacterMeshes } from './buildMeshes'
import { CHARACTER_PRESETS } from './presets'

export function createCharacter(presetId: CharacterPresetId): CharacterObject {
  const preset = CHARACTER_PRESETS[presetId]
  const built = buildSkeleton(preset)
  const meshes = buildCharacterMeshes(built, preset.color)

  built.armature.add(meshes.body)
  built.armature.add(meshes.faceMarker)
  built.root.updateMatrixWorld(true)

  return {
    root: built.root,
    skeleton: built.skeleton,
    presetId,
    color: preset.color,
    setColor(color: string) {
      meshes.bodyMaterial.color.set(color)
    },
    setFaceMarkerVisible(visible: boolean) {
      meshes.faceMarker.visible = visible
    },
    dispose() {
      meshes.body.geometry.dispose()
      meshes.bodyMaterial.dispose()
      meshes.faceMarker.geometry.dispose()
      meshes.faceMaterial.dispose()
      built.skeleton.dispose()
      built.root.removeFromParent()
    },
  }
}

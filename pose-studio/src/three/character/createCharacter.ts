import { MathUtils, Vector3 } from 'three'
import type {
  CharacterObject,
  CharacterPresetId,
} from '../../types/character'
import type { BoneRotations, RootOffset } from '../../types/pose'
import { buildSkeleton, BONE_PREFIX } from './buildSkeleton'
import { buildCharacterMeshes } from './buildMeshes'
import { CHARACTER_PRESETS } from './presets'

export function createCharacter(presetId: CharacterPresetId): CharacterObject {
  const preset = CHARACTER_PRESETS[presetId]
  const built = buildSkeleton(preset)
  const meshes = buildCharacterMeshes(built, preset.color)

  built.armature.add(meshes.body)
  built.armature.add(meshes.faceMarker)
  built.root.updateMatrixWorld(true)

  const defaultPose: BoneRotations = {}
  for (const [name, euler] of Object.entries(built.defaults)) {
    defaultPose[name] = {
      x: MathUtils.radToDeg(euler.x),
      y: MathUtils.radToDeg(euler.y),
      z: MathUtils.radToDeg(euler.z),
    }
  }

  const hips = built.skeleton.bones.find(
    (bone) => bone.name === `${BONE_PREFIX}Hips`,
  )
  const defaultRootPosition: RootOffset = hips
    ? [hips.position.x, hips.position.y, hips.position.z]
    : [0, 0, 0]

  const lowestVertex = new Vector3()
  const positionAttribute = meshes.body.geometry.getAttribute('position')
  const skinIndexAttribute = meshes.body.geometry.getAttribute('skinIndex')
  const footBoneIndices = new Set<number>()

  built.skeleton.bones.forEach((bone, index) => {
    if (bone.name.includes('Foot') || bone.name.includes('ToeBase')) {
      footBoneIndices.add(index)
    }
  })

  function computeLowest(filterFeet: boolean): number {
    if (!skinIndexAttribute) {
      return 0
    }

    built.root.updateMatrixWorld(true)
    let lowest = Number.POSITIVE_INFINITY

    for (let index = 0; index < positionAttribute.count; index += 1) {
      const boneIndex = skinIndexAttribute.getX(index)
      if (filterFeet && !footBoneIndices.has(boneIndex)) {
        continue
      }

      lowestVertex.fromBufferAttribute(positionAttribute, index)
      meshes.body.applyBoneTransform(index, lowestVertex)
      meshes.body.localToWorld(lowestVertex)
      if (lowestVertex.y < lowest) {
        lowest = lowestVertex.y
      }
    }

    return Number.isFinite(lowest) ? lowest : 0
  }

  return {
    root: built.root,
    body: meshes.body,
    skeleton: built.skeleton,
    presetId,
    color: preset.color,
    defaultPose,
    defaultRootPosition,
    setColor(color: string) {
      meshes.bodyMaterial.color.set(color)
    },
    setFaceMarkerVisible(visible: boolean) {
      meshes.faceMarker.visible = visible
    },
    getLowestFootY() {
      return computeLowest(true)
    },
    getLowestBodyY() {
      return computeLowest(false)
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

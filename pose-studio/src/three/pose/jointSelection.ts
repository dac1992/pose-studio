import type { ThreeEvent } from '@react-three/fiber'
import { SkinnedMesh } from 'three'
import { BONE_PREFIX } from '../character/buildSkeleton'

export const HEAD_BONE = `${BONE_PREFIX}Head`

export function readBoneFromPointerEvent(
  event: ThreeEvent<MouseEvent>,
): string | null {
  const object = event.object

  if (object.name === 'FaceMarker') {
    return HEAD_BONE
  }

  if (!(object instanceof SkinnedMesh)) {
    return null
  }

  const faceIndex = event.faceIndex
  if (faceIndex === undefined || faceIndex === null) {
    return null
  }

  const index = object.geometry.getIndex()
  const skinIndex = object.geometry.getAttribute('skinIndex')
  if (!skinIndex) {
    return null
  }

  const vertexIndex = index ? index.getX(faceIndex * 3) : faceIndex * 3
  const boneIndex = skinIndex.getX(vertexIndex)
  const bone = object.skeleton.bones[boneIndex]
  return bone ? bone.name : null
}

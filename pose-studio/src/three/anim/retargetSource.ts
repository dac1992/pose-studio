import { Quaternion, Vector3 } from 'three'
import type {
  AnimationClip,
  Object3D,
  Skeleton,
  SkinnedMesh,
} from 'three'
import { HIP_SOURCE_BONE } from './boneMap'

export type RetargetSource = {
  root: Object3D
  skeleton: Skeleton
  clips: AnimationClip[]
  hipRestY: number
  pelvisRestPosition: Vector3
  restWorldQuats: Map<string, Quaternion>
}

function findSkinnedMesh(root: Object3D): SkinnedMesh | null {
  const meshes: SkinnedMesh[] = []
  root.traverse((object) => {
    if ((object as SkinnedMesh).isSkinnedMesh) {
      meshes.push(object as SkinnedMesh)
    }
  })
  return meshes[0] ?? null
}

export function createRetargetSource(
  root: Object3D,
  clips: AnimationClip[],
): RetargetSource {
  const mesh = findSkinnedMesh(root)
  if (!mesh) {
    throw new Error('CC0 动画源缺少蒙皮骨架')
  }

  const skeleton = mesh.skeleton
  const pelvis = skeleton.bones.find(
    (bone) => bone.name === HIP_SOURCE_BONE,
  )
  if (!pelvis) {
    throw new Error('CC0 动画源缺少 pelvis 骨骼')
  }

  root.updateMatrixWorld(true)
  const restWorldQuats = new Map<string, Quaternion>()
  for (const bone of skeleton.bones) {
    restWorldQuats.set(
      bone.name,
      bone.getWorldQuaternion(new Quaternion()),
    )
  }
  const pelvisRestPosition = pelvis.getWorldPosition(new Vector3())

  return {
    root,
    skeleton,
    clips,
    hipRestY: pelvisRestPosition.y,
    pelvisRestPosition,
    restWorldQuats,
  }
}

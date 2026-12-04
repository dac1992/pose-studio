import {
  AnimationClip,
  Bone,
  QuaternionKeyframeTrack,
  SkinnedMesh,
  VectorKeyframeTrack,
} from 'three'
import type { KeyframeTrack, Object3D } from 'three'
import type { CharacterObject } from '../../types/character'

const BONES_TRACK =
  /^\.bones\[(.+)\]\.(quaternion|position|scale)$/

const FRAME_STEP = 1 / 30

export function toExportClip(clip: AnimationClip): AnimationClip {
  const tracks = clip.tracks.map((track) => {
    const match = BONES_TRACK.exec(track.name)
    const copy = track.clone()
    if (match) {
      copy.name = `${match[1].replace(/:/g, '_')}.${match[2]}`
    } else {
      copy.name = track.name.replace(/:/g, '_')
    }
    return copy
  })
  return new AnimationClip(clip.name, clip.duration, tracks)
}

export function buildCurrentPoseClip(
  character: CharacterObject,
): AnimationClip {
  const times = new Float32Array([0, FRAME_STEP])
  const tracks: KeyframeTrack[] = []
  const hips = character.skeleton.bones.find((bone) =>
    bone.name.endsWith(':Hips'),
  )

  for (const bone of character.skeleton.bones) {
    const quaternion = bone.quaternion
    const nodeName = bone.name.replace(/:/g, '_')
    const values = new Float32Array([
      quaternion.x,
      quaternion.y,
      quaternion.z,
      quaternion.w,
      quaternion.x,
      quaternion.y,
      quaternion.z,
      quaternion.w,
    ])
    tracks.push(
      new QuaternionKeyframeTrack(
        `${nodeName}.quaternion`,
        times,
        values,
      ),
    )
  }

  if (hips) {
    const position = hips.position
    const nodeName = hips.name.replace(/:/g, '_')
    const values = new Float32Array([
      position.x,
      position.y,
      position.z,
      position.x,
      position.y,
      position.z,
    ])
    tracks.push(
      new VectorKeyframeTrack(
        `${nodeName}.position`,
        times,
        values,
      ),
    )
  }

  return new AnimationClip('CurrentPose', FRAME_STEP, tracks)
}

export function validateExport(
  root: Object3D,
  clips: AnimationClip[],
): string[] {
  const errors: string[] = []
  const boneNames = new Set<string>()
  let skinnedMeshCount = 0

  root.traverse((object) => {
    if (object instanceof Bone) {
      boneNames.add(object.name)
    }
    if (object instanceof SkinnedMesh) {
      skinnedMeshCount += 1
    }
  })

  if (skinnedMeshCount === 0) {
    errors.push('场景中没有可导出的蒙皮网格')
  }
  if (boneNames.size === 0) {
    errors.push('场景中没有骨骼')
  }

  for (const clip of clips) {
    if (clip.tracks.length === 0) {
      errors.push(`动作 ${clip.name} 没有轨道`)
      continue
    }
    for (const track of clip.tracks) {
      const separator = track.name.lastIndexOf('.')
      const nodeName =
        separator > 0 ? track.name.slice(0, separator) : ''
      if (!nodeName || !boneNames.has(nodeName)) {
        errors.push(
          `动作 ${clip.name} 引用了不存在的骨骼：${nodeName || track.name}`,
        )
        continue
      }
    }
  }

  return errors
}

import {
  AnimationClip,
  AnimationMixer,
  Bone,
  Quaternion,
  QuaternionKeyframeTrack,
  Vector3,
  VectorKeyframeTrack,
} from 'three'
import type { KeyframeTrack } from 'three'
import type { CharacterObject } from '../../types/character'
import type { GroundMode } from '../../types/pose'
import { applyPoseToCharacter } from '../pose/applyPose'
import { ANIMATION_BONE_MAP, HIP_SOURCE_BONE } from './boneMap'
import type { RetargetSource } from './retargetSource'

const HIPS_TARGET = 'mixamorig:Hips'

function primaryChild(bone: Bone): Bone | null {
  const children = bone.children.filter(
    (child): child is Bone => child instanceof Bone,
  )
  if (children.length === 0) {
    return null
  }
  if (bone.name.endsWith('Hand')) {
    return (
      children.find((child) => child.name.includes('Middle1')) ??
      children[0]
    )
  }
  return children[0]
}

export function retargetClip(
  character: CharacterObject,
  source: RetargetSource,
  sourceClip: AnimationClip,
  fps = 30,
  groundMode: GroundMode = 'feet',
): AnimationClip {
  applyPoseToCharacter(character, character.defaultPose, [0, 0, 0])
  character.root.updateMatrixWorld(true)

  const targetBones = character.skeleton.bones
  const targetRestWorld = new Map<string, Quaternion>()
  for (const bone of targetBones) {
    targetRestWorld.set(
      bone.name,
      bone.getWorldQuaternion(new Quaternion()),
    )
  }

  const sourceBones = new Map<string, Bone>()
  for (const bone of source.skeleton.bones) {
    sourceBones.set(bone.name, bone)
  }

  const childMap = new Map<string, Bone | null>()
  for (const bone of targetBones) {
    childMap.set(bone.name, primaryChild(bone))
  }

  const scale =
    source.hipRestY > 1e-6
      ? character.defaultRootPosition[1] / source.hipRestY
      : 1

  const numFrames = Math.max(
    2,
    Math.round(sourceClip.duration * fps),
  )
  const times = new Float32Array(numFrames)
  const values = new Map<string, Float32Array>()
  for (const bone of targetBones) {
    values.set(bone.name, new Float32Array(numFrames * 4))
  }
  const hipPositions = new Float32Array(numFrames * 3)

  const mixer = new AnimationMixer(source.root)
  const action = mixer.clipAction(sourceClip)
  action.play()

  const sourcePelvis = sourceBones.get(HIP_SOURCE_BONE)
  const sourcePelvisPosition = new Vector3()

  for (let frame = 0; frame < numFrames; frame += 1) {
    const time = frame / fps
    times[frame] = time
    mixer.setTime(time)
    source.root.updateMatrixWorld(true)

    const worldQuats = new Map<string, Quaternion>()

    for (const bone of targetBones) {
      const parentWorld =
        bone.parent instanceof Bone
          ? (worldQuats.get(bone.parent.name) ?? new Quaternion())
          : new Quaternion()

      const sourceName = ANIMATION_BONE_MAP[bone.name]
      const sourceBone = sourceName
        ? sourceBones.get(sourceName)
        : undefined
      const child = childMap.get(bone.name)
      const sourceChildName = child
        ? ANIMATION_BONE_MAP[child.name]
        : undefined
      const sourceChild = sourceChildName
        ? sourceBones.get(sourceChildName)
        : undefined

      const local = new Quaternion()
      let world = new Quaternion()
      let hasDirection = false

      if (bone.name.endsWith('Foot') || bone.name.endsWith('ToeBase')) {
        const restWorld =
          targetRestWorld.get(bone.name) ?? new Quaternion()
        local.copy(parentWorld).invert().multiply(restWorld)
        world = restWorld
        hasDirection = true
      } else if (sourceBone && sourceChild && child) {
        const from = sourceBone.getWorldPosition(new Vector3())
        const to = sourceChild.getWorldPosition(new Vector3())
        const direction = to.sub(from)

        if (direction.lengthSq() > 1e-8) {
          const restLocal = child.position.clone().normalize()
          const desiredLocal = direction
            .normalize()
            .applyQuaternion(parentWorld.clone().invert())
          local.setFromUnitVectors(restLocal, desiredLocal)
          world = parentWorld.clone().multiply(local)
          hasDirection = true
        }
      }

      if (!hasDirection) {
        const sourceRest = sourceName
          ? source.restWorldQuats.get(sourceName)
          : undefined

        if (sourceBone && sourceRest) {
          const sourceCurrent = sourceBone.getWorldQuaternion(
            new Quaternion(),
          )
          const delta = sourceCurrent.multiply(
            sourceRest.clone().invert(),
          )
          const targetRest =
            targetRestWorld.get(bone.name) ?? new Quaternion()
          const desiredWorld = delta.multiply(targetRest)
          local.copy(parentWorld).invert().multiply(desiredWorld)
          world = desiredWorld
        } else {
          world = parentWorld
        }
      }

      const array = values.get(bone.name)
      if (array) {
        array[frame * 4] = local.x
        array[frame * 4 + 1] = local.y
        array[frame * 4 + 2] = local.z
        array[frame * 4 + 3] = local.w
      }
      worldQuats.set(bone.name, world)
    }

    if (sourcePelvis) {
      sourcePelvis.getWorldPosition(sourcePelvisPosition)
      const dx =
        (sourcePelvisPosition.x - source.pelvisRestPosition.x) *
        scale
      const dy =
        (sourcePelvisPosition.y - source.pelvisRestPosition.y) *
        scale
      const dz =
        (sourcePelvisPosition.z - source.pelvisRestPosition.z) *
        scale
      hipPositions[frame * 3] =
        character.defaultRootPosition[0] + dx
      hipPositions[frame * 3 + 1] =
        character.defaultRootPosition[1] + dy
      hipPositions[frame * 3 + 2] =
        character.defaultRootPosition[2] + dz
    }

    for (const bone of targetBones) {
      const array = values.get(bone.name)
      if (!array) {
        continue
      }
      bone.quaternion.set(
        array[frame * 4],
        array[frame * 4 + 1],
        array[frame * 4 + 2],
        array[frame * 4 + 3],
      )
    }

    const hipsBone = targetBones.find(
      (bone) => bone.name === HIPS_TARGET,
    )
    if (hipsBone) {
      hipsBone.position.set(
        hipPositions[frame * 3],
        hipPositions[frame * 3 + 1],
        hipPositions[frame * 3 + 2],
      )
    }

    character.root.updateMatrixWorld(true)
    const lowestFoot =
      groundMode === 'body'
        ? character.getLowestBodyY()
        : character.getLowestFootY()
    if (lowestFoot < -0.001 && hipsBone) {
      hipPositions[frame * 3 + 1] -= lowestFoot
      hipsBone.position.y -= lowestFoot
      character.root.updateMatrixWorld(true)
    }
  }

  const tracks: KeyframeTrack[] = []
  for (const bone of targetBones) {
    const array = values.get(bone.name)
    if (!array) {
      continue
    }
    tracks.push(
      new QuaternionKeyframeTrack(
        `.bones[${bone.name}].quaternion`,
        times,
        array,
      ),
    )
  }
  tracks.push(
    new VectorKeyframeTrack(
      `.bones[${HIPS_TARGET}].position`,
      times,
      hipPositions,
    ),
  )

  return new AnimationClip(
    sourceClip.name,
    sourceClip.duration,
    tracks,
  )
}

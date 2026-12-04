import {
  AnimationClip,
  QuaternionKeyframeTrack,
  VectorKeyframeTrack,
} from 'three'
import type { KeyframeTrack } from 'three'
import {
  buildFingerRotations,
  GESTURES,
  type FingerState,
  type GestureId,
  type HandSide,
} from '../../config/fingerGestures'
import type { CharacterObject } from '../../types/character'
import type {
  BoneRotations,
  EulerDegrees,
  RootOffset,
} from '../../types/pose'
import { applyPoseToCharacter } from '../pose/applyPose'
import { solveTwoBoneIK } from '../pose/TwoBoneIK'
import {
  PROCEDURAL_DEFINITIONS,
  type PoseSpec,
} from './proceduralPoses'

const PREFIX = 'mixamorig:'
const HIPS = `${PREFIX}Hips`

function clonePose(pose: BoneRotations): BoneRotations {
  const clone: BoneRotations = {}
  for (const [name, rotation] of Object.entries(pose)) {
    clone[name] = { ...rotation }
  }
  return clone
}

function setEuler(
  pose: BoneRotations,
  shortName: string,
  euler: Partial<EulerDegrees>,
): void {
  const key = `${PREFIX}${shortName}`
  const current = pose[key] ?? { x: 0, y: 0, z: 0 }
  pose[key] = { ...current, ...euler }
}

function mergeRotations(
  pose: BoneRotations,
  rotations: BoneRotations,
): void {
  for (const [name, rotation] of Object.entries(rotations)) {
    pose[name] = { ...rotation }
  }
}

function gestureState(id: GestureId): FingerState {
  const gesture =
    GESTURES.find((item) => item.id === id) ?? GESTURES[0]
  return {
    curls: { ...gesture.curls },
    thumbSpread: gesture.thumbSpread,
  }
}

function applySpec(pose: BoneRotations, spec: PoseSpec): void {
  if (spec.hips) setEuler(pose, 'Hips', spec.hips)
  if (spec.spine) setEuler(pose, 'Spine', spec.spine)
  if (spec.spine1) setEuler(pose, 'Spine1', spec.spine1)
  if (spec.spine2) setEuler(pose, 'Spine2', spec.spine2)
  if (spec.neck) setEuler(pose, 'Neck', spec.neck)
  if (spec.head) setEuler(pose, 'Head', spec.head)
}

function applyFingers(pose: BoneRotations, spec: PoseSpec): void {
  const sides: Array<[HandSide, GestureId | undefined]> = [
    ['Left', spec.leftFingers],
    ['Right', spec.rightFingers],
  ]
  for (const [side, gesture] of sides) {
    if (gesture) {
      mergeRotations(
        pose,
        buildFingerRotations(side, gestureState(gesture)),
      )
    }
  }
}

function applyArms(
  character: CharacterObject,
  pose: BoneRotations,
  spec: PoseSpec,
): void {
  if (spec.leftArm) {
    const solution = solveTwoBoneIK(
      character,
      'leftArm',
      spec.leftArm,
      0,
    )
    if (solution) {
      mergeRotations(pose, solution.rotations)
    }
  }
  if (spec.rightArm) {
    const solution = solveTwoBoneIK(
      character,
      'rightArm',
      spec.rightArm,
      0,
    )
    if (solution) {
      mergeRotations(pose, solution.rotations)
    }
  }
}

export function createProceduralAction(
  character: CharacterObject,
  actionId: string,
): AnimationClip | null {
  const definition = PROCEDURAL_DEFINITIONS[actionId]
  if (!definition) {
    return null
  }

  const basePose = clonePose(character.defaultPose)
  const bones = character.skeleton.bones
  const times = new Float32Array(definition.frames)
  const values = new Map<string, Float32Array>()
  for (const bone of bones) {
    values.set(bone.name, new Float32Array(definition.frames * 4))
  }
  const hipValues = new Float32Array(definition.frames * 3)
  const hips = bones.find((bone) => bone.name === HIPS)

  for (let frame = 0; frame < definition.frames; frame += 1) {
    const t =
      definition.frames === 1 ? 0 : frame / (definition.frames - 1)
    times[frame] = definition.duration * t
    applyPoseToCharacter(character, basePose, [0, 0, 0])
    const spec = definition.spec(character, t)
    const pose = clonePose(basePose)
    applySpec(pose, spec)
    let offset: RootOffset = spec.hipsOffset
      ? ([...spec.hipsOffset] as RootOffset)
      : [0, 0, 0]

    applyPoseToCharacter(character, pose, offset)
    applyArms(character, pose, spec)
    applyFingers(pose, spec)
    applyPoseToCharacter(character, pose, offset)

    if (definition.snapToGround) {
      const lowest = character.getLowestBodyY()
      if (Number.isFinite(lowest) && Math.abs(lowest) > 0.0005) {
        offset = [offset[0], offset[1] - lowest, offset[2]]
        applyPoseToCharacter(character, pose, offset)
      }
    }

    for (const bone of bones) {
      const array = values.get(bone.name)
      if (!array) {
        continue
      }
      array[frame * 4] = bone.quaternion.x
      array[frame * 4 + 1] = bone.quaternion.y
      array[frame * 4 + 2] = bone.quaternion.z
      array[frame * 4 + 3] = bone.quaternion.w
    }
    if (hips) {
      hipValues[frame * 3] = hips.position.x
      hipValues[frame * 3 + 1] = hips.position.y
      hipValues[frame * 3 + 2] = hips.position.z
    }
  }

  const tracks: KeyframeTrack[] = []
  for (const bone of bones) {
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
    new VectorKeyframeTrack(`.bones[${HIPS}].position`, times, hipValues),
  )

  return new AnimationClip(actionId, definition.duration, tracks)
}

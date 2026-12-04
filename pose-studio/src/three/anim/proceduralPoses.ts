import { Quaternion, Vector3 } from 'three'
import { CHARACTER_PRESETS } from '../character/presets'
import type { CharacterObject } from '../../types/character'
import type { EulerDegrees, RootOffset } from '../../types/pose'
import type { GestureId } from '../../config/fingerGestures'

const PREFIX = 'mixamorig:'

export type PoseSpec = {
  hips?: Partial<EulerDegrees>
  spine?: Partial<EulerDegrees>
  spine1?: Partial<EulerDegrees>
  spine2?: Partial<EulerDegrees>
  neck?: Partial<EulerDegrees>
  head?: Partial<EulerDegrees>
  hipsOffset?: RootOffset
  leftArm?: Vector3
  rightArm?: Vector3
  leftFingers?: GestureId
  rightFingers?: GestureId
}

export type ProceduralDefinition = {
  duration: number
  frames: number
  snapToGround?: boolean
  spec: (character: CharacterObject, t: number) => PoseSpec
}

const OPEN: GestureId = 'open'
const HALF: GestureId = 'half'
const FIST: GestureId = 'fist'
const POINT: GestureId = 'point'

export function heightScale(character: CharacterObject): number {
  return CHARACTER_PRESETS[character.presetId].height / 1.8
}

export function bonePosition(
  character: CharacterObject,
  shortName: string,
): Vector3 {
  const bone = character.skeleton.bones.find(
    (item) => item.name === `${PREFIX}${shortName}`,
  )
  if (!bone) {
    throw new Error(`Missing bone: ${shortName}`)
  }
  return bone.getWorldPosition(new Vector3())
}

export function facePoint(character: CharacterObject): Vector3 {
  const head = character.skeleton.bones.find(
    (item) => item.name === `${PREFIX}Head`,
  )
  if (!head) {
    throw new Error('Missing Head bone')
  }
  const preset = CHARACTER_PRESETS[character.presetId]
  const radius = preset.height / preset.headRatio / 2
  const quaternion = head.getWorldQuaternion(new Quaternion())
  const up = new Vector3(0, 1, 0).applyQuaternion(quaternion)
  const forward = new Vector3(0, 0, 1).applyQuaternion(quaternion)
  return head
    .getWorldPosition(new Vector3())
    .addScaledVector(up, radius * 1.05)
    .addScaledVector(forward, radius * 0.92)
}

export const PROCEDURAL_DEFINITIONS: Record<string, ProceduralDefinition> = {
  wave: {
    duration: 2,
    frames: 5,
    spec: (character, t) => {
      const shoulder = bonePosition(character, 'RightArm')
      const scale = heightScale(character)
      const swing = Math.sin(t * Math.PI * 2)
      return {
        rightArm: new Vector3(
          shoulder.x + swing * 0.25 * scale,
          shoulder.y + 0.52 * scale,
          shoulder.z + 0.06 * scale,
        ),
        rightFingers: OPEN,
      }
    },
  },
  point: {
    duration: 2,
    frames: 3,
    spec: (character, t) => {
      const shoulder = bonePosition(character, 'RightArm')
      const scale = heightScale(character)
      return {
        rightArm: new Vector3(
          shoulder.x,
          shoulder.y + 0.04 * scale,
          shoulder.z + (0.55 + 0.02 * Math.sin(t * Math.PI * 2)) * scale,
        ),
        rightFingers: POINT,
      }
    },
  },
  think: {
    duration: 3,
    frames: 3,
    spec: (character, t) => {
      const face = facePoint(character)
      const scale = heightScale(character)
      return {
        rightArm: new Vector3(
          face.x - 0.03 * scale,
          face.y - 0.05 * scale,
          face.z + 0.02 * scale,
        ),
        rightFingers: HALF,
        head: { x: 8, y: 2 * Math.cos(t * Math.PI * 2), z: -5 },
        spine: { x: 2 },
      }
    },
  },
  cry: {
    duration: 3,
    frames: 5,
    spec: (character, t) => {
      const face = facePoint(character)
      const scale = heightScale(character)
      const sob = Math.cos(t * Math.PI * 4)
      return {
        leftArm: new Vector3(
          face.x + 0.04 * scale,
          face.y - 0.02 * scale,
          face.z + 0.02 * scale,
        ),
        rightArm: new Vector3(
          face.x - 0.04 * scale,
          face.y - 0.02 * scale,
          face.z + 0.02 * scale,
        ),
        leftFingers: OPEN,
        rightFingers: OPEN,
        head: { x: 22 + 2 * sob },
        spine: { x: 8 + sob },
        spine1: { x: 4 },
      }
    },
  },
  angry: {
    duration: 2,
    frames: 5,
    spec: (character, t) => {
      const shake = Math.cos(t * Math.PI * 4)
      const scale = heightScale(character)
      const left = bonePosition(character, 'LeftArm')
      const right = bonePosition(character, 'RightArm')
      return {
        leftArm: new Vector3(
          left.x + 0.03 * scale,
          left.y - 0.18 * scale,
          left.z + 0.28 * scale,
        ),
        rightArm: new Vector3(
          right.x - 0.03 * scale,
          right.y - 0.18 * scale,
          right.z + 0.28 * scale,
        ),
        leftFingers: FIST,
        rightFingers: FIST,
        spine: { x: 6, z: 1.2 * shake },
        spine1: { x: 2 },
        head: { x: 6, z: 1.5 * shake },
      }
    },
  },
  lie: {
    duration: 3,
    frames: 3,
    snapToGround: true,
    spec: (character, t) => {
      const scale = heightScale(character)
      const targetY = 0.2 * scale
      const offsetY = targetY - character.defaultRootPosition[1]
      return {
        hips: { x: -90 },
        hipsOffset: [0, offsetY, 0],
        leftFingers: OPEN,
        rightFingers: OPEN,
        spine: { x: 1 + 0.8 * Math.cos(t * Math.PI * 2) },
      }
    },
  },
}

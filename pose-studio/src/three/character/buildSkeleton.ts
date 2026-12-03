import { Bone, Euler, Group, Skeleton, Vector3 } from 'three'
import type { CharacterPreset, RigDimensions } from '../../types/character'
import { computeDimensions } from './presets'

export const BONE_PREFIX = 'mixamorig:'

export type FingerChain = {
  side: 'Left' | 'Right'
  names: [string, string, string]
  tipLength: number
}

export type BuiltSkeleton = {
  root: Group
  armature: Group
  bones: Record<string, Bone>
  boneList: Bone[]
  skeleton: Skeleton
  dims: RigDimensions
  defaults: Record<string, Euler>
  fingerChains: FingerChain[]
}

const FINGER_LAYOUT = [
  { key: 'Thumb', zFactor: 0.55, xInner: 0.18, xBias: 0.55, zBias: 0.45, length: 0.72 },
  { key: 'Index', zFactor: 0.28, xInner: 0, xBias: 0, zBias: 0.12, length: 0.96 },
  { key: 'Middle', zFactor: 0, xInner: 0, xBias: 0, zBias: 0, length: 1 },
  { key: 'Ring', zFactor: -0.28, xInner: 0, xBias: 0, zBias: -0.12, length: 0.93 },
  { key: 'Pinky', zFactor: -0.55, xInner: 0, xBias: 0, zBias: -0.26, length: 0.8 },
] as const

export function buildSkeleton(preset: CharacterPreset): BuiltSkeleton {
  const dims = computeDimensions(preset)
  const root = new Group()
  root.name = 'Character'
  const armature = new Group()
  armature.name = 'Armature'
  root.add(armature)

  const bones: Record<string, Bone> = {}
  const boneList: Bone[] = []
  const fingerChains: FingerChain[] = []

  function addBone(shortName: string, parent: Bone | Group, position: Vector3): Bone {
    const bone = new Bone()
    bone.name = BONE_PREFIX + shortName
    bone.position.copy(position)
    parent.add(bone)
    bones[shortName] = bone
    boneList.push(bone)
    return bone
  }

  const hips = addBone('Hips', armature, new Vector3(0, dims.pelvisY, 0))
  const spine = addBone('Spine', hips, new Vector3(0, dims.spineY - dims.pelvisY, 0))
  const spine1 = addBone('Spine1', spine, new Vector3(0, dims.spine1Y - dims.spineY, 0))
  const spine2 = addBone('Spine2', spine1, new Vector3(0, dims.spine2Y - dims.spine1Y, 0))
  const neck = addBone('Neck', spine2, new Vector3(0, dims.neckBaseY - dims.spine2Y, 0))
  addBone('Head', neck, new Vector3(0, dims.neckLength, 0))

  function addArms(side: 'Left' | 'Right', sign: 1 | -1): void {
    const shoulder = addBone(
      `${side}Shoulder`,
      spine2,
      new Vector3(0, dims.shoulderY - dims.spine2Y, 0),
    )
    const armDir = new Vector3(sign * 0.42, -0.91, 0).normalize()
    const foreDir = new Vector3(sign * 0.18, -0.984, 0).normalize()

    const arm = addBone(
      `${side}Arm`,
      shoulder,
      new Vector3(sign * dims.shoulderHalf, 0, 0),
    )
    const foreArm = addBone(
      `${side}ForeArm`,
      arm,
      armDir.clone().multiplyScalar(dims.upperArm),
    )
    const hand = addBone(
      `${side}Hand`,
      foreArm,
      foreDir.clone().multiplyScalar(dims.forearm),
    )

    const spread = dims.handLength * 0.55
    for (const finger of FINGER_LAYOUT) {
      const baseOffset = new Vector3(
        -sign * finger.xInner * dims.handLength,
        0,
        finger.zFactor * spread,
      ).addScaledVector(foreDir, dims.handLength)

      const direction = foreDir
        .clone()
        .add(new Vector3(-sign * finger.xBias, 0, finger.zBias))
        .normalize()

      const scale = dims.fingerLength * finger.length
      const segmentLengths = [scale * 0.4, scale * 0.34, scale * 0.26]

      const first = addBone(`${side}Hand${finger.key}1`, hand, baseOffset)
      const second = addBone(
        `${side}Hand${finger.key}2`,
        first,
        direction.clone().multiplyScalar(segmentLengths[0]),
      )
      const third = addBone(
        `${side}Hand${finger.key}3`,
        second,
        direction.clone().multiplyScalar(segmentLengths[1]),
      )

      fingerChains.push({
        side,
        names: [first.name.slice(BONE_PREFIX.length), second.name.slice(BONE_PREFIX.length), third.name.slice(BONE_PREFIX.length)],
        tipLength: segmentLengths[2],
      })
    }
  }

  function addLegs(side: 'Left' | 'Right', sign: 1 | -1): void {
    const upLeg = addBone(
      `${side}UpLeg`,
      hips,
      new Vector3(sign * dims.hipHalf, dims.hipJointY - dims.pelvisY, 0),
    )
    const leg = addBone(`${side}Leg`, upLeg, new Vector3(0, -dims.upperLeg, 0))
    const foot = addBone(`${side}Foot`, leg, new Vector3(0, -dims.lowerLeg, 0))
    addBone(
      `${side}ToeBase`,
      foot,
      new Vector3(0, -dims.ankleY * 0.55, dims.footLength * 0.7),
    )
  }

  addArms('Left', 1)
  addArms('Right', -1)
  addLegs('Left', 1)
  addLegs('Right', -1)

  if (preset.hunchDeg !== 0) {
    spine.rotation.x = (preset.hunchDeg * Math.PI) / 180
  }

  root.updateMatrixWorld(true)

  const skeleton = new Skeleton(boneList)
  const defaults: Record<string, Euler> = {}
  for (const bone of boneList) {
    defaults[bone.name] = bone.rotation.clone()
  }

  return {
    root,
    armature,
    bones,
    boneList,
    skeleton,
    dims,
    defaults,
    fingerChains,
  }
}

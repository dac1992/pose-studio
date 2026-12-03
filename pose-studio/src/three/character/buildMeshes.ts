import {
  MeshStandardMaterial,
  Quaternion,
  SkinnedMesh,
  Vector3,
} from 'three'
import type { RigidPart } from './geometry'
import { boxAt, capsuleBetween, mergeRigidParts, sphereAt } from './geometry'
import type { BuiltSkeleton } from './buildSkeleton'
import { BONE_PREFIX } from './buildSkeleton'

export type BuiltMeshes = {
  body: SkinnedMesh
  bodyMaterial: MeshStandardMaterial
  faceMarker: SkinnedMesh
  faceMaterial: MeshStandardMaterial
}

const UNIT = new Vector3(1, 1, 1)

function shortName(boneName: string): string {
  return boneName.startsWith(BONE_PREFIX) ? boneName.slice(BONE_PREFIX.length) : boneName
}

export function buildCharacterMeshes(
  built: BuiltSkeleton,
  color: string,
): BuiltMeshes {
  const { bones, boneList, skeleton, dims, fingerChains } = built
  const indexByName = new Map<string, number>()
  const pos: Record<string, Vector3> = {}

  boneList.forEach((bone, index) => {
    const name = shortName(bone.name)
    indexByName.set(name, index)
    pos[name] = bone.getWorldPosition(new Vector3())
  })

  function boneIndex(name: string): number {
    const index = indexByName.get(name)
    if (index === undefined) {
      throw new Error(`Missing bone: ${name}`)
    }
    return index
  }

  const parts: RigidPart[] = []
  function addPart(geometry: RigidPart['geometry'], bone: string): void {
    parts.push({ geometry, boneIndex: boneIndex(bone) })
  }

  const headQuat = bones.Head.getWorldQuaternion(new Quaternion())
  const headUp = new Vector3(0, 1, 0).applyQuaternion(headQuat)
  const faceForward = new Vector3(0, 0, 1).applyQuaternion(headQuat)
  const headCenter = pos.Head.clone().addScaledVector(headUp, dims.headRadius * 1.02)

  addPart(
    sphereAt(pos.Hips, dims.hipRadius, new Vector3(1.12, 0.82, 0.92)),
    'Hips',
  )

  addPart(
    capsuleBetween(pos.Hips, pos.Spine1, dims.torsoRadius * 0.9),
    'Spine',
  )
  addPart(
    capsuleBetween(pos.Spine1, pos.Spine2, dims.torsoRadius),
    'Spine1',
  )
  addPart(
    capsuleBetween(pos.Spine2, pos.Neck, dims.torsoRadius * 1.04),
    'Spine2',
  )

  addPart(
    capsuleBetween(pos.Neck, pos.Head, dims.headRadius * 0.34),
    'Neck',
  )
  addPart(
    sphereAt(headCenter, dims.headRadius, new Vector3(1, 1.08, 0.95), 12, 8),
    'Head',
  )

  for (const side of ['Left', 'Right'] as const) {
    addPart(
      capsuleBetween(pos[`${side}Shoulder`], pos[`${side}Arm`], dims.armRadius * 0.9),
      `${side}Shoulder`,
    )
    addPart(
      sphereAt(pos[`${side}Arm`], dims.armRadius * 1.12, UNIT),
      `${side}Arm`,
    )
    addPart(
      capsuleBetween(pos[`${side}Arm`], pos[`${side}ForeArm`], dims.armRadius),
      `${side}Arm`,
    )
    addPart(
      sphereAt(pos[`${side}ForeArm`], dims.armRadius * 1.08, UNIT),
      `${side}ForeArm`,
    )
    addPart(
      capsuleBetween(pos[`${side}ForeArm`], pos[`${side}Hand`], dims.armRadius * 0.9),
      `${side}ForeArm`,
    )
    addPart(
      sphereAt(pos[`${side}Hand`], dims.armRadius * 0.95, UNIT),
      `${side}Hand`,
    )

    const handDirection = new Vector3()
      .subVectors(pos[`${side}Hand`], pos[`${side}ForeArm`])
      .normalize()
    const handEnd = pos[`${side}Hand`]
      .clone()
      .addScaledVector(handDirection, dims.handLength)

    addPart(
      capsuleBetween(pos[`${side}Hand`], handEnd, dims.armRadius * 0.78),
      `${side}Hand`,
    )

    addPart(
      capsuleBetween(pos[`${side}UpLeg`], pos[`${side}Leg`], dims.legRadius),
      `${side}UpLeg`,
    )
    addPart(
      sphereAt(pos[`${side}UpLeg`], dims.legRadius * 1.08, UNIT),
      `${side}UpLeg`,
    )
    addPart(
      capsuleBetween(pos[`${side}Leg`], pos[`${side}Foot`], dims.legRadius * 0.9),
      `${side}Leg`,
    )
    addPart(
      sphereAt(pos[`${side}Leg`], dims.legRadius * 1.04, UNIT),
      `${side}Leg`,
    )
    addPart(
      sphereAt(pos[`${side}Foot`], dims.legRadius * 0.85, UNIT),
      `${side}Foot`,
    )

    const footCenter = new Vector3(
      pos[`${side}Foot`].x,
      pos[`${side}Foot`].y * 0.5,
      pos[`${side}Foot`].z + dims.footLength * 0.3,
    )
    addPart(
      boxAt(
        footCenter,
        new Vector3(dims.legRadius * 2.1, pos[`${side}Foot`].y, dims.footLength * 0.85),
      ),
      `${side}Foot`,
    )

    const toeCenter = new Vector3(
      pos[`${side}ToeBase`].x,
      pos[`${side}ToeBase`].y,
      pos[`${side}ToeBase`].z + dims.footLength * 0.07,
    )
    addPart(
      boxAt(
        toeCenter,
        new Vector3(
          dims.legRadius * 1.7,
          dims.ankleY * 0.55,
          dims.footLength * 0.24,
        ),
      ),
      `${side}ToeBase`,
    )
  }

  for (const chain of fingerChains) {
    const [first, second, third] = chain.names
    const p1 = pos[first]
    const p2 = pos[second]
    const p3 = pos[third]
    const tipDirection = new Vector3().subVectors(p3, p2).normalize()
    const tip = p3.clone().addScaledVector(tipDirection, chain.tipLength)

    addPart(capsuleBetween(p1, p2, dims.armRadius * 0.36, 5, 2), first)
    addPart(capsuleBetween(p2, p3, dims.armRadius * 0.34, 5, 2), second)
    addPart(capsuleBetween(p3, tip, dims.armRadius * 0.32, 5, 2), third)
  }

  const bodyGeometry = mergeRigidParts(parts)
  const bodyMaterial = new MeshStandardMaterial({
    color,
    roughness: 0.54,
    metalness: 0.04,
  })
  const body = new SkinnedMesh(bodyGeometry, bodyMaterial)
  body.name = 'Body'
  body.castShadow = true
  body.frustumCulled = false
  body.bind(skeleton)

  const faceCenter = headCenter
    .clone()
    .addScaledVector(faceForward, dims.headRadius * 0.92)
  const faceGeometry = boxAt(
    faceCenter,
    new Vector3(
      dims.headRadius * 1.05,
      dims.headRadius * 0.26,
      dims.headRadius * 0.2,
    ),
    headQuat,
  )

  const faceMaterial = new MeshStandardMaterial({
    color: '#FFD400',
    roughness: 0.35,
    metalness: 0.05,
    emissive: '#4a3800',
    emissiveIntensity: 0.35,
  })
  const faceMarker = new SkinnedMesh(
    mergeRigidParts([
      { geometry: faceGeometry, boneIndex: boneIndex('Head') },
    ]),
    faceMaterial,
  )
  faceMarker.name = 'FaceMarker'
  faceMarker.castShadow = false
  faceMarker.frustumCulled = false
  faceMarker.bind(skeleton)

  return { body, bodyMaterial, faceMarker, faceMaterial }
}

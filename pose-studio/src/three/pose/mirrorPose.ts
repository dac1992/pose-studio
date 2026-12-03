import type { BoneRotations } from '../../types/pose'

export function mirrorBoneName(name: string): string {
  if (name.includes('Left')) {
    return name.replace('Left', 'Right')
  }
  if (name.includes('Right')) {
    return name.replace('Right', 'Left')
  }
  return name
}

export function mirrorBoneRotations(bones: BoneRotations): BoneRotations {
  const mirrored: BoneRotations = {}

  for (const [name, rotation] of Object.entries(bones)) {
    mirrored[mirrorBoneName(name)] = {
      x: rotation.x,
      y: -rotation.y,
      z: -rotation.z,
    }
  }

  return mirrored
}

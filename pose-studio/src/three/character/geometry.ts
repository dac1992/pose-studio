import {
  BoxGeometry,
  BufferGeometry,
  CapsuleGeometry,
  Float32BufferAttribute,
  Matrix4,
  Quaternion,
  SphereGeometry,
  Uint16BufferAttribute,
  Vector3,
} from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'

export type RigidPart = {
  geometry: BufferGeometry
  boneIndex: number
}

const Y_AXIS = new Vector3(0, 1, 0)
const UNIT_SCALE = new Vector3(1, 1, 1)

export function capsuleBetween(
  from: Vector3,
  to: Vector3,
  radius: number,
  radialSegments = 7,
  capSegments = 3,
): BufferGeometry {
  const delta = new Vector3().subVectors(to, from)
  const distance = delta.length()

  if (distance < 1e-5) {
    return sphereAt(from, radius, UNIT_SCALE, radialSegments, 4)
  }

  const direction = delta.normalize()
  const quaternion = new Quaternion().setFromUnitVectors(Y_AXIS, direction)
  const midpoint = new Vector3().addVectors(from, to).multiplyScalar(0.5)
  const cylinderLength = Math.max(distance - radius * 2, 0.0005)

  const geometry = new CapsuleGeometry(radius, cylinderLength, capSegments, radialSegments)
  geometry.applyMatrix4(new Matrix4().compose(midpoint, quaternion, UNIT_SCALE))
  return geometry
}

export function sphereAt(
  center: Vector3,
  radius: number,
  scale: Vector3,
  widthSegments = 10,
  heightSegments = 7,
): BufferGeometry {
  const geometry = new SphereGeometry(radius, widthSegments, heightSegments)
  geometry.scale(scale.x, scale.y, scale.z)
  geometry.translate(center.x, center.y, center.z)
  return geometry
}

export function boxAt(
  center: Vector3,
  size: Vector3,
  quaternion?: Quaternion,
): BufferGeometry {
  const geometry = new BoxGeometry(size.x, size.y, size.z)
  if (quaternion) {
    geometry.applyQuaternion(quaternion)
  }
  geometry.translate(center.x, center.y, center.z)
  return geometry
}

function bindRigid(geometry: BufferGeometry, boneIndex: number): void {
  geometry.deleteAttribute('uv')

  const count = geometry.attributes.position.count
  const skinIndex = new Uint16BufferAttribute(new Uint16Array(count * 4), 4)
  const skinWeight = new Float32BufferAttribute(new Float32Array(count * 4), 4)

  for (let i = 0; i < count; i += 1) {
    skinIndex.setXYZW(i, boneIndex, 0, 0, 0)
    skinWeight.setXYZW(i, 1, 0, 0, 0)
  }

  geometry.setAttribute('skinIndex', skinIndex)
  geometry.setAttribute('skinWeight', skinWeight)
}

export function mergeRigidParts(parts: RigidPart[]): BufferGeometry {
  if (parts.length === 0) {
    throw new Error('Cannot merge an empty part list')
  }

  const geometries = parts.map((part) => {
    bindRigid(part.geometry, part.boneIndex)
    return part.geometry
  })

  const merged = mergeGeometries(geometries, false)

  for (const geometry of geometries) {
    geometry.dispose()
  }

  if (!merged) {
    throw new Error('Failed to merge character geometry')
  }

  return merged
}

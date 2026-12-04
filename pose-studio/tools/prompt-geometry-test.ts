import { Quaternion, Vector3 } from 'three'
import { createCharacter } from '../src/three/character/createCharacter'
import { applyPoseToCharacter } from '../src/three/pose/applyPose'
import type { BoneRotations, RootOffset } from '../src/types/pose'

const character = createCharacter('male')
const failures: string[] = []

function check(condition: boolean, message: string) {
  if (!condition) {
    failures.push(message)
  }
}

function apply(bones: BoneRotations, root: RootOffset = [0, 0, 0]) {
  applyPoseToCharacter(character, bones, root)
  character.root.updateMatrixWorld(true)
}

function world(name: string): Vector3 {
  const bone = character.skeleton.bones.find(
    (candidate) => candidate.name === name,
  )
  if (!bone) {
    throw new Error(`missing bone: ${name}`)
  }
  return bone.getWorldPosition(new Vector3())
}

// 站立：双臂自然下垂，左手在 +X 侧，右手在 -X 侧
apply({})
const leftHand = world('mixamorig:LeftHand')
const rightHand = world('mixamorig:RightHand')
check(
  leftHand.x > 0.15,
  `standing left hand should be on +X, got ${leftHand.x.toFixed(2)}`,
)
check(
  rightHand.x < -0.15,
  `standing right hand should be on -X, got ${rightHand.x.toFixed(2)}`,
)
check(
  leftHand.y < 1.2,
  `standing left hand too high: ${leftHand.y.toFixed(2)}`,
)

// 坐下：大腿 x=-90、膝盖 x=90，脚在前方且接近地面
apply(
  {
    'mixamorig:LeftUpLeg': { x: -90, y: 0, z: 0 },
    'mixamorig:RightUpLeg': { x: -90, y: 0, z: 0 },
    'mixamorig:LeftLeg': { x: 90, y: 0, z: 0 },
    'mixamorig:RightLeg': { x: 90, y: 0, z: 0 },
    'mixamorig:Spine': { x: 5, y: 0, z: 0 },
  },
  [0, -0.35, 0],
)
const sittingFoot = world('mixamorig:LeftFoot')
check(
  sittingFoot.z > 0.15,
  `sitting foot should be in front, got z=${sittingFoot.z.toFixed(2)}`,
)
check(
  sittingFoot.y < 0.2,
  `sitting foot should be near ground, got y=${sittingFoot.y.toFixed(2)}`,
)

// 躺下：Hips x=-90，头部降到地面附近
apply({ 'mixamorig:Hips': { x: -90, y: 0, z: 0 } }, [0, -0.85, 0])
const lyingHead = world('mixamorig:Head')
check(
  lyingHead.y < 0.5,
  `lying head should be low, got y=${lyingHead.y.toFixed(2)}`,
)

// 哭：双手抬到脸前
apply({
  'mixamorig:Spine': { x: 15, y: 0, z: 0 },
  'mixamorig:Head': { x: 20, y: 0, z: 0 },
  'mixamorig:LeftArm': { x: -60, y: 0, z: -20 },
  'mixamorig:RightArm': { x: -60, y: 0, z: 20 },
  'mixamorig:LeftForeArm': { x: -80, y: 0, z: 0 },
  'mixamorig:RightForeArm': { x: -80, y: 0, z: 0 },
})
const cryingHand = world('mixamorig:LeftHand')
const cryingHead = world('mixamorig:Head')
check(
  cryingHand.distanceTo(cryingHead) < 0.75,
  `crying hands should reach face, distance=${cryingHand.distanceTo(cryingHead).toFixed(2)}`,
)

// 指人：右手向前（+Z）
apply({
  'mixamorig:RightArm': { x: -80, y: 0, z: 10 },
  'mixamorig:RightForeArm': { x: -10, y: 0, z: 0 },
})
const pointingHand = world('mixamorig:RightHand')
const pointingShoulder = world('mixamorig:RightArm')
check(
  pointingHand.z > pointingShoulder.z + 0.3,
  `pointing hand should be forward, z=${pointingHand.z.toFixed(2)} shoulder=${pointingShoulder.z.toFixed(2)}`,
)

// 头部 y+ 应向角色左侧（+X）转；Spine z+ 应向角色右侧（-X）倾
apply({ 'mixamorig:Head': { x: 0, y: 30, z: 0 } })
const headBone = character.skeleton.bones.find(
  (bone) => bone.name === 'mixamorig:Head',
)
if (!headBone) {
  throw new Error('missing Head bone')
}
const headForward = new Vector3(0, 0, 1).applyQuaternion(
  headBone.getWorldQuaternion(new Quaternion()),
)
check(
  headForward.x > 0.2,
  `head y+ should look to character left (+X), got x=${headForward.x.toFixed(2)}`,
)

apply({ 'mixamorig:Spine': { x: 0, y: 0, z: 30 } })
const tiltedHead = world('mixamorig:Head')
check(
  tiltedHead.x < -0.1,
  `spine z+ should tilt to character right (-X), got x=${tiltedHead.x.toFixed(2)}`,
)

character.dispose()
console.log(
  failures.length === 0
    ? 'OK: prompt examples match rig geometry (stand/sit/lie/cry/point)'
    : `FAILED:\n${failures.join('\n')}`,
)
process.exit(failures.length === 0 ? 0 : 1)

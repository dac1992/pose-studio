import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { AnimationMixer, Vector3 } from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { createCharacter } from '../src/three/character/createCharacter'
import { createRetargetSource } from '../src/three/anim/retargetSource'
import { retargetClip } from '../src/three/anim/retarget'
import { applyPoseToCharacter } from '../src/three/pose/applyPose'

const assetPath = join(
  process.cwd(),
  'public/animations/cc0/UAL1_Standard.glb',
)
const buffer = await readFile(assetPath)
const arrayBuffer = buffer.buffer.slice(
  buffer.byteOffset,
  buffer.byteOffset + buffer.byteLength,
)

const gltf = await new GLTFLoader().parseAsync(arrayBuffer, '')
gltf.scene.updateMatrixWorld(true)
const source = createRetargetSource(gltf.scene, gltf.animations)
console.log(
  `[retarget] source hip y=${source.hipRestY.toFixed(3)} bones=${source.skeleton.bones.length}`,
)

const character = createCharacter('male')
const clip = gltf.animations.find((item) => item.name === 'Walk_Loop')
if (!clip) {
  throw new Error('Walk_Loop not found')
}

const targetClip = retargetClip(character, source, clip, 30)
console.log(
  `[retarget] clip=${targetClip.name} duration=${targetClip.duration.toFixed(2)} tracks=${targetClip.tracks.length}`,
)

applyPoseToCharacter(character, character.defaultPose, [0, 0, 0])

const mixer = new AnimationMixer(character.body)
const action = mixer.clipAction(targetClip)
action.play()

const hips = character.skeleton.bones.find(
  (bone) => bone.name === 'mixamorig:Hips',
)
const leftFoot = character.skeleton.bones.find(
  (bone) => bone.name === 'mixamorig:LeftFoot',
)
const leftHand = character.skeleton.bones.find(
  (bone) => bone.name === 'mixamorig:LeftHand',
)
if (!hips || !leftFoot || !leftHand) {
  throw new Error('Target bones missing')
}

mixer.update(0)
character.root.updateMatrixWorld(true)
const hipAt0 = hips.position.clone()
const footAt0 = leftFoot.getWorldPosition(new Vector3())
const handAt0 = leftHand.getWorldPosition(new Vector3())

mixer.update(0.5)
character.root.updateMatrixWorld(true)
const hipAt05 = hips.position.clone()
const footAt05 = leftFoot.getWorldPosition(new Vector3())
const handAt05 = leftHand.getWorldPosition(new Vector3())

console.log(`[retarget] hip t0=${hipAt0.toArray().map((v) => v.toFixed(3))}`)
console.log(`[retarget] hip t0.5=${hipAt05.toArray().map((v) => v.toFixed(3))}`)
console.log(
  `[retarget] left foot t0=${footAt0.toArray().map((v) => v.toFixed(3))} moved=${footAt0.distanceTo(footAt05).toFixed(4)}`,
)
console.log(
  `[retarget] left hand moved=${handAt0.distanceTo(handAt05).toFixed(4)}`,
)
console.log(
  `[retarget] foot lowest y=${Math.min(footAt0.y, footAt05.y).toFixed(3)}`,
)

if (footAt0.distanceTo(footAt05) < 0.01) {
  console.log('[retarget] FAILED: feet did not move')
  process.exitCode = 1
} else {
  console.log('[retarget] OK')
}

character.dispose()

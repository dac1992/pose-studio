import { AnimationClip, QuaternionKeyframeTrack } from 'three'
import { createCharacter } from '../src/three/character/createCharacter'
import {
  toExportClip,
  validateExport,
} from '../src/three/export/animations'
import { buildCharacterGLB } from '../src/three/export/buildCharacterGLB'

const character = createCharacter('male')
const times = new Float32Array([0, 1 / 30])
const values = new Float32Array(8)

const bad = toExportClip(
  new AnimationClip('bad', 1 / 30, [
    new QuaternionKeyframeTrack(
      '.bones[mixamorig:DoesNotExist].quaternion',
      times,
      values,
    ),
  ]),
)
const badErrors = validateExport(character.root, [bad])
if (!badErrors.some((error) => error.includes('不存在的骨骼'))) {
  throw new Error(`missing-bone validation did not fire: ${badErrors.join('; ')}`)
}

let threw = false
try {
  await buildCharacterGLB(character.root, [bad])
} catch (error) {
  threw =
    error instanceof Error && error.message.includes('不存在的骨骼')
}
if (!threw) {
  throw new Error('buildCharacterGLB did not abort on a bad track')
}

const colonCount = character.skeleton.bones.filter((bone) =>
  bone.name.includes(':'),
).length
if (colonCount !== 52) {
  throw new Error(`bone names not restored after failure: ${colonCount}/52`)
}

const emptyErrors = validateExport(character.root, [
  new AnimationClip('empty', 1 / 30, []),
])
if (!emptyErrors.some((error) => error.includes('没有轨道'))) {
  throw new Error(`empty clip validation did not fire: ${emptyErrors.join('; ')}`)
}

const nodeClip = toExportClip(
  new AnimationClip('node', 1 / 30, [
    new QuaternionKeyframeTrack(
      'mixamorig:Hips.quaternion',
      times,
      values,
    ),
  ]),
)
if (nodeClip.tracks[0].name !== 'mixamorig_Hips.quaternion') {
  throw new Error(`node track not sanitized: ${nodeClip.tracks[0].name}`)
}

console.log(
  `OK: missing bone, empty clip, node track sanitize, ${colonCount} bones restored`,
)
character.dispose()

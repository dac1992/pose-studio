import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { AnimationMixer } from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { createCharacter } from '../src/three/character/createCharacter'
import { createRetargetSource } from '../src/three/anim/retargetSource'
import { retargetClip } from '../src/three/anim/retarget'
import { applyGroundCorrection } from '../src/three/anim/ground'
import { applyPoseToCharacter } from '../src/three/pose/applyPose'
import type { CharacterPresetId } from '../src/types/character'

const PRESETS: CharacterPresetId[] = ['male', 'female', 'old', 'child']
const CLIPS = [
  'Idle_Loop',
  'Walk_Loop',
  'Sprint_Loop',
  'Idle_Talking_Loop',
]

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

let failed = false

for (const preset of PRESETS) {
  const character = createCharacter(preset)
  const retargeted = new Map<string, ReturnType<typeof retargetClip>>()

  for (const clipName of CLIPS) {
    const sourceClip = gltf.animations.find(
      (clip) => clip.name === clipName,
    )
    if (!sourceClip) {
      console.log(`[ground] ${preset} ${clipName}: missing clip`)
      failed = true
      continue
    }

    const targetClip = retargetClip(character, source, sourceClip, 30)
    retargeted.set(clipName, targetClip)
    applyPoseToCharacter(character, character.defaultPose, [0, 0, 0])

    const mixer = new AnimationMixer(character.body)
    const action = mixer.clipAction(targetClip)
    action.play()

    let lowest = Number.POSITIVE_INFINITY
    const samples = Math.max(
      2,
      Math.ceil(targetClip.duration * 30),
    )
    for (let frame = 0; frame <= samples; frame += 1) {
      mixer.setTime((targetClip.duration * frame) / samples)
      character.root.updateMatrixWorld(true)
      applyGroundCorrection(character)
      lowest = Math.min(lowest, character.getLowestFootY())
    }

    console.log(
      `[ground] ${preset} ${clipName} lowestFootY=${lowest.toFixed(4)}`,
    )
    if (lowest < -0.001) {
      failed = true
    }

    mixer.stopAllAction()
  }

  const walkClip = retargeted.get('Walk_Loop')
  const talkClip = retargeted.get('Idle_Talking_Loop')
  if (walkClip && talkClip) {
    applyPoseToCharacter(character, character.defaultPose, [0, 0, 0])
    const mixer = new AnimationMixer(character.body)
    const walkAction = mixer.clipAction(walkClip)
    const talkAction = mixer.clipAction(talkClip)
    walkAction.play()
    talkAction.reset().play()
    talkAction.setEffectiveWeight(0)
    walkAction.crossFadeTo(talkAction, 0.25, false)

    let crossLowest = Number.POSITIVE_INFINITY
    for (let step = 0; step <= 20; step += 1) {
      mixer.update(0.0125)
      character.root.updateMatrixWorld(true)
      applyGroundCorrection(character)
      crossLowest = Math.min(
        crossLowest,
        character.getLowestFootY(),
      )
    }

    console.log(
      `[ground] ${preset} crossfade Walk->Talk lowestFootY=${crossLowest.toFixed(4)}`,
    )
    if (crossLowest < -0.001) {
      failed = true
    }
    mixer.stopAllAction()
  }

  character.dispose()
}

if (failed) {
  console.log('[ground] FAILED: foot mesh below -0.005')
  process.exitCode = 1
} else {
  console.log('[ground] OK: all presets/clips/crossfade grounded within 1mm')
}

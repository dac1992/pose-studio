import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { AnimationMixer } from 'three'
import type { AnimationClip } from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { ACTIONS } from '../src/config/actions'
import { createCharacter } from '../src/three/character/createCharacter'
import { createRetargetSource } from '../src/three/anim/retargetSource'
import { retargetClip } from '../src/three/anim/retarget'
import { createProceduralAction } from '../src/three/anim/proceduralActions'
import { applyGroundCorrection } from '../src/three/anim/ground'
import { applyPoseToCharacter } from '../src/three/pose/applyPose'
import type { CharacterPresetId } from '../src/types/character'

const PRESETS: CharacterPresetId[] = ['male', 'female', 'old', 'child']
const SOURCES = {
  ual1: join(process.cwd(), 'public/animations/cc0/UAL1_Standard.glb'),
  ual2: join(process.cwd(), 'public/animations/cc0/UAL2_Standard.glb'),
} as const

async function loadSource(path: string) {
  const buffer = await readFile(path)
  const arrayBuffer = buffer.buffer.slice(
    buffer.byteOffset,
    buffer.byteOffset + buffer.byteLength,
  )
  const gltf = await new GLTFLoader().parseAsync(arrayBuffer, '')
  gltf.scene.updateMatrixWorld(true)
  return createRetargetSource(gltf.scene, gltf.animations)
}

const sourceData = {
  ual1: await loadSource(SOURCES.ual1),
  ual2: await loadSource(SOURCES.ual2),
}

let failed = false

for (const preset of PRESETS) {
  const character = createCharacter(preset)
  const generated = new Map<string, AnimationClip>()

  for (const action of ACTIONS) {
    let clip: AnimationClip | null = null
    const mode = action.groundMode ?? 'feet'
    if (action.source === 'procedural') {
      clip = createProceduralAction(character, action.id)
    } else if (action.clip) {
      const source = sourceData[action.source]
      const sourceClip = source.clips.find(
        (item) => item.name === action.clip,
      )
      if (sourceClip) {
        clip = retargetClip(character, source, sourceClip, 30, mode)
      }
    }

    if (!clip) {
      console.log(`[ground] ${preset} ${action.id}: missing clip`)
      failed = true
      continue
    }
    generated.set(action.id, clip)
    applyPoseToCharacter(character, character.defaultPose, [0, 0, 0])

    const mixer = new AnimationMixer(character.body)
    const mixerAction = mixer.clipAction(clip)
    mixerAction.play()

    let lowest = Number.POSITIVE_INFINITY
    const samples = Math.max(2, Math.ceil(clip.duration * 30))
    for (let frame = 0; frame <= samples; frame += 1) {
      mixer.setTime((clip.duration * frame) / samples)
      character.root.updateMatrixWorld(true)
      applyGroundCorrection(character, mode)
      const value =
        mode === 'body'
          ? character.getLowestBodyY()
          : character.getLowestFootY()
      lowest = Math.min(lowest, value)
    }

    console.log(
      `[ground] ${preset} ${action.id} lowestFootY=${lowest.toFixed(4)}`,
    )
    if (lowest < -0.001) {
      failed = true
    }
    mixer.stopAllAction()
  }

  const walkClip = generated.get('walk')
  const talkClip = generated.get('talk')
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
  console.log('[ground] FAILED: foot mesh below -0.001')
  process.exitCode = 1
} else {
  console.log('[ground] OK: all actions/presets/crossfade grounded within 1mm')
}

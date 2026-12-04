import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { ACTIONS } from '../src/config/actions'
import { createCharacter } from '../src/three/character/createCharacter'
import {
  buildCurrentPoseClip,
  toExportClip,
} from '../src/three/export/animations'
import { buildCharacterGLB } from '../src/three/export/buildCharacterGLB'
import { createProceduralAction } from '../src/three/anim/proceduralActions'
import { retargetClip } from '../src/three/anim/retarget'
import { createRetargetSource } from '../src/three/anim/retargetSource'
import { applyPoseToCharacter } from '../src/three/pose/applyPose'

class NodeFileReader {
  result: ArrayBuffer | string | null = null
  onloadend: (() => void) | null = null
  onerror: ((error: unknown) => void) | null = null

  readAsArrayBuffer(blob: Blob): void {
    blob
      .arrayBuffer()
      .then((buffer) => {
        this.result = buffer
        this.onloadend?.()
      })
      .catch((error: unknown) => {
        this.onerror?.(error)
      })
  }
}

;(globalThis as { FileReader?: typeof FileReader }).FileReader =
  NodeFileReader as unknown as typeof FileReader

const here = dirname(fileURLToPath(import.meta.url))
const publicDir = join(here, '..', 'public', 'animations', 'cc0')
const outputDir = join(here, 'output')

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

const sources = {
  ual1: await loadSource(join(publicDir, 'UAL1_Standard.glb')),
  ual2: await loadSource(join(publicDir, 'UAL2_Standard.glb')),
}

const character = createCharacter('male')
const clips = []

for (const action of ACTIONS) {
  if (action.source === 'procedural') {
    const clip = createProceduralAction(character, action.id)
    if (clip) {
      clip.name = action.id
      clips.push(clip)
    }
    continue
  }

  const source = sources[action.source]
  const sourceClip = action.clip
    ? source.clips.find((clip) => clip.name === action.clip)
    : undefined
  if (sourceClip) {
    const clip = retargetClip(
      character,
      source,
      sourceClip,
      30,
      action.groundMode ?? 'feet',
    )
    clip.name = action.id
    clips.push(clip)
  }
}

applyPoseToCharacter(character, character.defaultPose, [0, 0, 0])
const exportClips = [
  ...clips.map(toExportClip),
  buildCurrentPoseClip(character),
]
const glb = await buildCharacterGLB(character.root, exportClips)

await mkdir(outputDir, { recursive: true })
const outputPath = join(outputDir, 'character-animated.glb')
await writeFile(outputPath, Buffer.from(glb))

console.log(
  `[export-full] ${outputPath} bytes=${glb.byteLength} actions=${clips.length} clips=${exportClips.length}`,
)

character.dispose()

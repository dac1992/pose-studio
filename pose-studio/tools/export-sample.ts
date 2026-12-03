import { mkdir, writeFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { createCharacter } from '../src/three/character/createCharacter'
import { buildCharacterGLB } from '../src/three/export/buildCharacterGLB'
import {
  CHARACTER_PRESETS,
  CHARACTER_PRESET_LIST,
} from '../src/three/character/presets'
import type { CharacterPresetId } from '../src/types/character'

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
const outputDir = join(here, 'output')
const arg = process.argv[2] ?? 'male'

const ids: CharacterPresetId[] =
  arg === 'all'
    ? CHARACTER_PRESET_LIST.map((preset) => preset.id)
    : [arg as CharacterPresetId]

for (const id of ids) {
  if (!(id in CHARACTER_PRESETS)) {
    console.error(`[export] unknown preset: ${id}`)
    process.exit(1)
  }

  const character = createCharacter(id)
  const result = await buildCharacterGLB(character.root)

  await mkdir(outputDir, { recursive: true })
  const file = join(outputDir, `character-${id}.glb`)
  await writeFile(file, Buffer.from(result))

  let meshCount = 0
  character.root.traverse((object) => {
    if (object.type === 'Mesh' || object.type === 'SkinnedMesh') {
      meshCount += 1
    }
  })

  console.log(
    `[export] ${file} bytes=${result.byteLength} meshes=${meshCount} bones=${character.skeleton.bones.length}`,
  )

  character.dispose()
}

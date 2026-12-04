import type { AnimationClip, Object3D } from 'three'
import { buildCharacterGLB } from './buildCharacterGLB'

function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  link.remove()
  window.setTimeout(() => URL.revokeObjectURL(url), 1000)
}

export function sanitizeGlbFilename(value: string): string {
  const trimmed = value.trim().replace(/\.glb$/i, '')
  const safe = trimmed
    .replace(/[\\/:*?"<>|]/g, '-')
    .replace(/\s+/g, '-')
    .slice(0, 64)
  return safe.length > 0 ? safe : 'character-pose'
}

export type CharacterExportResult = {
  savedName: string
  size: number
  animationCount: number
}

export async function exportCharacterGLB(
  root: Object3D,
  filename: string,
  options: { animations?: AnimationClip[] } = {},
): Promise<CharacterExportResult> {
  const animations = options.animations ?? []
  const data = await buildCharacterGLB(root, animations)
  const savedName = `${sanitizeGlbFilename(filename)}.glb`

  downloadBlob(new Blob([data], { type: 'model/gltf-binary' }), savedName)
  return {
    savedName,
    size: data.byteLength,
    animationCount: animations.length,
  }
}

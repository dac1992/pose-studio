import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { UAL1_SOURCE } from '../../config/actions'
import { usePoseStore } from '../../store/usePoseStore'
import type { CharacterObject } from '../../types/character'
import { applyPoseToCharacter } from '../pose/applyPose'
import {
  createRetargetSource,
  type RetargetSource,
} from './retargetSource'
import { retargetClip } from './retarget'

let sourcePromise: Promise<RetargetSource> | null = null
const clipCache = new Map<string, ReturnType<typeof retargetClip>>()

function loadSource(): Promise<RetargetSource> {
  if (!sourcePromise) {
    sourcePromise = (async () => {
      const gltf = await new GLTFLoader().loadAsync(UAL1_SOURCE)
      return createRetargetSource(gltf.scene, gltf.animations)
    })().catch((error: unknown) => {
      sourcePromise = null
      throw error
    })
  }

  return sourcePromise
}

export async function loadActionClip(
  character: CharacterObject,
  clipName: string,
) {
  const cacheKey = `${character.presetId}:${clipName}`
  const cached = clipCache.get(cacheKey)
  if (cached) {
    return cached
  }

  const source = await loadSource()
  const sourceClip = source.clips.find(
    (item) => item.name === clipName,
  )
  if (!sourceClip) {
    throw new Error(`动画片段不存在：${clipName}`)
  }

  const pose = usePoseStore.getState()
  const targetClip = retargetClip(character, source, sourceClip, 30)
  applyPoseToCharacter(character, pose.bones, pose.rootOffset)
  targetClip.name = clipName
  clipCache.set(cacheKey, targetClip)
  return targetClip
}

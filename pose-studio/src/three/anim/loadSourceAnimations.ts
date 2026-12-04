import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import type { AnimationClip } from 'three'
import {
  SOURCE_URLS,
  type ActionDefinition,
} from '../../config/actions'
import { usePoseStore } from '../../store/usePoseStore'
import type { CharacterObject } from '../../types/character'
import { applyPoseToCharacter } from '../pose/applyPose'
import { createProceduralAction } from './proceduralActions'
import { retargetClip } from './retarget'
import {
  createRetargetSource,
  type RetargetSource,
} from './retargetSource'

type SourceKey = 'ual1' | 'ual2'

const sourceCache = new Map<SourceKey, Promise<RetargetSource>>()
const clipCache = new Map<string, AnimationClip>()

function loadSource(source: SourceKey): Promise<RetargetSource> {
  const cached = sourceCache.get(source)
  if (cached) {
    return cached
  }

  const promise = (async () => {
    const gltf = await new GLTFLoader().loadAsync(SOURCE_URLS[source])
    return createRetargetSource(gltf.scene, gltf.animations)
  })().catch((error: unknown) => {
    sourceCache.delete(source)
    throw error
  })

  sourceCache.set(source, promise)
  return promise
}

export async function loadActionClip(
  character: CharacterObject,
  action: ActionDefinition,
): Promise<AnimationClip> {
  const cacheKey = `${character.presetId}:${action.id}`
  const cached = clipCache.get(cacheKey)
  if (cached) {
    return cached
  }

  const pose = usePoseStore.getState()
  let clip: AnimationClip | null = null

  if (action.source === 'procedural') {
    clip = createProceduralAction(character, action.id)
  } else {
    const source = await loadSource(action.source)
    const sourceClip = action.clip
      ? source.clips.find((item) => item.name === action.clip)
      : undefined
    if (!sourceClip) {
      throw new Error(`动画片段不存在：${action.clip ?? action.id}`)
    }
    clip = retargetClip(
      character,
      source,
      sourceClip,
      30,
      action.groundMode ?? 'feet',
    )
    clip.name = action.id
  }

  if (!clip) {
    throw new Error(`动作生成失败：${action.id}`)
  }

  applyPoseToCharacter(character, pose.bones, pose.rootOffset)
  clipCache.set(cacheKey, clip)
  return clip
}

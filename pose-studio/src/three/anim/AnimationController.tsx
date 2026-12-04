import { useEffect, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import {
  AnimationMixer,
  Euler,
  LoopOnce,
  LoopRepeat,
  MathUtils,
} from 'three'
import type { AnimationAction } from 'three'
import { ACTIONS } from '../../config/actions'
import { useAnimationStore } from '../../store/useAnimationStore'
import { useCharacterStore } from '../../store/useCharacterStore'
import { usePoseStore } from '../../store/usePoseStore'
import type { BoneRotations, RootOffset } from '../../types/pose'
import { setAnimationCaptureHandler } from './animationBridge'
import { applyGroundCorrection } from './ground'
import { loadActionClip } from './loadSourceAnimations'

export function AnimationController() {
  const character = useCharacterStore((state) => state.character)
  const currentActionId = useAnimationStore(
    (state) => state.currentActionId,
  )
  const requestNonce = useAnimationStore((state) => state.requestNonce)
  const loop = useAnimationStore((state) => state.loop)
  const speed = useAnimationStore((state) => state.speed)
  const seekNonce = useAnimationStore((state) => state.seekNonce)
  const restartNonce = useAnimationStore((state) => state.restartNonce)
  const isPlaying = useAnimationStore((state) => state.isPlaying)
  const groundMode =
    ACTIONS.find((item) => item.id === currentActionId)?.groundMode ??
    'feet'

  const mixerRef = useRef<AnimationMixer | null>(null)
  const actionRef = useRef<AnimationAction | null>(null)
  const progressTimer = useRef(0)
  const capturedRef = useRef(false)

  useEffect(() => {
    if (!character) {
      useAnimationStore.getState().pause()
      return
    }

    const mixer = new AnimationMixer(character.body)
    const onFinished = (event: { action: AnimationAction }) => {
      if (event.action !== actionRef.current) {
        return
      }
      capturedRef.current = false
      useAnimationStore.getState().setProgress(1)
      useAnimationStore.getState().pause()
    }

    mixer.addEventListener('finished', onFinished)
    mixer.timeScale = useAnimationStore.getState().speed
    mixerRef.current = mixer
    actionRef.current = null
    capturedRef.current = false

    return () => {
      mixer.removeEventListener('finished', onFinished)
      mixer.stopAllAction()
      if (mixerRef.current === mixer) {
        mixerRef.current = null
        actionRef.current = null
      }
    }
  }, [character])

  useEffect(() => {
    if (!character || !currentActionId) {
      return
    }

    const mixer = mixerRef.current
    const definition = ACTIONS.find((item) => item.id === currentActionId)
    if (!mixer || !definition) {
      if (!definition) {
        useAnimationStore.getState().setError('未找到动作定义')
      }
      return
    }

    const activeMixer = mixer
    const activeCharacter = character
    const activeDefinition = definition
    const previous = actionRef.current
    let cancelled = false

    async function run() {
      try {
        const clip = await loadActionClip(
          activeCharacter,
          activeDefinition,
        )
        if (cancelled) {
          return
        }

        const action = activeMixer.clipAction(clip)
        const state = useAnimationStore.getState()
        const shouldLoop = state.loop
        action.reset()
        action.setLoop(
          shouldLoop ? LoopRepeat : LoopOnce,
          shouldLoop ? Infinity : 1,
        )
        action.clampWhenFinished = !shouldLoop
        action.play()

        if (previous && previous !== action) {
          if (previous.enabled) {
            previous.crossFadeTo(action, state.crossfade, false)
          } else {
            previous.stop()
          }
        }

        actionRef.current = action
        capturedRef.current = false
        activeMixer.timeScale = state.speed
        state.setProgress(0)
        state.setLoaded()
      } catch (error) {
        if (!cancelled) {
          useAnimationStore
            .getState()
            .setError(
              error instanceof Error ? error.message : '动画加载失败',
            )
        }
      }
    }

    run()

    return () => {
      cancelled = true
    }
  }, [character, currentActionId, requestNonce])

  useEffect(() => {
    const action = actionRef.current
    if (!action) {
      return
    }
    action.setLoop(
      loop ? LoopRepeat : LoopOnce,
      loop ? Infinity : 1,
    )
    action.clampWhenFinished = !loop
  }, [loop, currentActionId])

  useEffect(() => {
    if (mixerRef.current) {
      mixerRef.current.timeScale = speed
    }
  }, [speed])

  useEffect(() => {
    if (isPlaying) {
      capturedRef.current = false
      if (actionRef.current) {
        actionRef.current.paused = false
      }
    }
  }, [isPlaying])

  useEffect(() => {
    const action = actionRef.current
    const mixer = mixerRef.current
    if (!action || !mixer) {
      return
    }
    const progress = useAnimationStore.getState().seekProgress
    action.paused = false
    capturedRef.current = false
    action.time = progress * action.getClip().duration
    mixer.update(0)
    if (character) {
      applyGroundCorrection(character, groundMode)
    }
    useAnimationStore.getState().setProgress(progress)
  }, [seekNonce, character, groundMode])

  useEffect(() => {
    const action = actionRef.current
    const mixer = mixerRef.current
    if (!action || !mixer) {
      return
    }
    action.reset()
    action.play()
    action.paused = false
    capturedRef.current = false
    mixer.update(0)
    if (character) {
      applyGroundCorrection(character, groundMode)
    }
    useAnimationStore.getState().setProgress(0)
  }, [restartNonce, character, groundMode])

  useEffect(() => {
    setAnimationCaptureHandler(() => {
      const animation = useAnimationStore.getState()
      if (
        !animation.currentActionId ||
        animation.isLoading ||
        !actionRef.current ||
        capturedRef.current
      ) {
        return
      }
      capturedRef.current = true

      const currentCharacter = useCharacterStore.getState().character
      if (!currentCharacter) {
        return
      }

      const bones: BoneRotations = {}
      for (const bone of currentCharacter.skeleton.bones) {
        const euler = new Euler().setFromQuaternion(
          bone.quaternion,
          'XYZ',
        )
        bones[bone.name] = {
          x: MathUtils.radToDeg(euler.x),
          y: MathUtils.radToDeg(euler.y),
          z: MathUtils.radToDeg(euler.z),
        }
      }

      const hips = currentCharacter.skeleton.bones.find((bone) =>
        bone.name.endsWith(':Hips'),
      )
      const offset: RootOffset = hips
        ? [
            hips.position.x - currentCharacter.defaultRootPosition[0],
            hips.position.y - currentCharacter.defaultRootPosition[1],
            hips.position.z - currentCharacter.defaultRootPosition[2],
          ]
        : [0, 0, 0]

      usePoseStore.getState().replacePose(bones, offset)
      animation.pause()
    })

    return () => {
      setAnimationCaptureHandler(null)
    }
  }, [])

  useFrame((_, delta) => {
    const state = useAnimationStore.getState()
    const mixer = mixerRef.current
    const action = actionRef.current
    if (!mixer || !action || !state.isPlaying) {
      return
    }

    mixer.update(delta)
    if (character) {
      applyGroundCorrection(character, groundMode)
    }

    progressTimer.current += delta
    if (progressTimer.current >= 0.1) {
      progressTimer.current = 0
      const duration = action.getClip().duration
      const progress = duration > 0 ? action.time / duration : 0
      state.setProgress(progress)
    }
  })

  return null
}

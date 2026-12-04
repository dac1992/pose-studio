import { create } from 'zustand'
import type { CharacterObject } from '../types/character'
import type {
  BoneRotations,
  LimbId,
  PoleAngles,
  RootOffset,
  RotationAxis,
} from '../types/pose'
import { ZERO_ROTATION } from '../types/pose'
import { applyPoseToCharacter } from '../three/pose/applyPose'
import { captureAnimationForManualEdit } from '../three/anim/animationBridge'
import { mirrorBoneName, mirrorBoneRotations } from '../three/pose/mirrorPose'
import {
  getLimbTipPosition,
  solveTwoBoneIK,
} from '../three/pose/TwoBoneIK'
import { useCharacterStore } from './useCharacterStore'
import { sanitizePose } from '../lib/serialization'
import {
  loadStored,
  saveStored,
  STORAGE_KEYS,
} from '../lib/storage'
import {
  applyChange,
  clampRawRotation,
  clampRoot,
  clampRotation,
  cloneBones,
  MAX_HISTORY,
  pushPast,
  snapshotOf,
  snapshotsEqual,
  type PoseHistoryState,
} from './poseHistory'

const HIPS_BONE = 'mixamorig:Hips'

function createInitialPoleAngles(): PoleAngles {
  return { leftArm: 0, rightArm: 0, leftLeg: 0, rightLeg: 0 }
}

const storedPose = loadStored(STORAGE_KEYS.pose, sanitizePose, null)

type InitializeOptions = {
  preservePose?: boolean
}

type PoseState = PoseHistoryState & {
  defaults: BoneRotations
  selectedBone: string | null
  poleAngles: PoleAngles
  isIkDragging: boolean
  initialize: (
    character: CharacterObject,
    options?: InitializeOptions,
  ) => void
  selectBone: (bone: string | null) => void
  setBoneRotation: (bone: string, axis: RotationAxis, value: number) => void
  setBoneRotations: (rotations: BoneRotations) => void
  setRootOffset: (axis: 0 | 1 | 2, value: number) => void
  setPoleAngle: (limb: LimbId, value: number) => void
  setIkDragging: (dragging: boolean) => void
  replacePose: (bones: BoneRotations, rootOffset: RootOffset) => void
  beginTransaction: () => void
  endTransaction: () => void
  undo: () => void
  redo: () => void
  resetPose: () => void
  mirrorPose: () => void
  groundPose: () => void
}

export const usePoseStore = create<PoseState>((set, get) => ({
  bones: storedPose?.bones ?? {},
  defaults: {},
  rootOffset: storedPose?.rootOffset ?? [0, 0, 0],
  selectedBone: null,
  past: [],
  future: [],
  transaction: null,
  poleAngles: createInitialPoleAngles(),
  isIkDragging: false,

  initialize: (character, options) => {
    const defaults = cloneBones(character.defaultPose)
    const hasHips = character.skeleton.bones.some(
      (bone) => bone.name === HIPS_BONE,
    )
    const current = get()
    const preserve =
      options?.preservePose === true &&
      Object.keys(current.bones).length > 0

    set({
      defaults,
      bones: preserve ? cloneBones(current.bones) : cloneBones(defaults),
      rootOffset: preserve
        ? [...current.rootOffset]
        : [0, 0, 0],
      selectedBone: hasHips ? HIPS_BONE : null,
      past: [],
      future: [],
      transaction: null,
      poleAngles: createInitialPoleAngles(),
      isIkDragging: false,
    })
  },

  selectBone: (bone) => set({ selectedBone: bone }),

  replacePose: (bones, rootOffset) =>
    set({ bones, rootOffset }),

  setBoneRotation: (bone, axis, value) => {
    captureAnimationForManualEdit()
    set((state) => {
      const current = state.bones[bone] ?? ZERO_ROTATION
      const nextBones: BoneRotations = {
        ...state.bones,
        [bone]: { ...current, [axis]: clampRotation(value) },
      }
      return applyChange(state, nextBones, state.rootOffset)
    })
  },

  setBoneRotations: (rotations) => {
    captureAnimationForManualEdit()
    set((state) => {
      const nextBones: BoneRotations = { ...state.bones }
      for (const [name, rotation] of Object.entries(rotations)) {
        nextBones[name] = {
          x: clampRawRotation(rotation.x),
          y: clampRawRotation(rotation.y),
          z: clampRawRotation(rotation.z),
        }
      }
      return applyChange(state, nextBones, state.rootOffset)
    })
  },

  setRootOffset: (axis, value) => {
    captureAnimationForManualEdit()
    set((state) => {
      const nextOffset: RootOffset = [
        state.rootOffset[0],
        state.rootOffset[1],
        state.rootOffset[2],
      ]
      nextOffset[axis] = clampRoot(value)
      return applyChange(state, state.bones, nextOffset)
    })
  },

  setPoleAngle: (limb, value) => {
    const character = useCharacterStore.getState().character
    if (!character) {
      return
    }

    captureAnimationForManualEdit()
    const state = get()
    const angle = ((Math.round(value) % 360) + 360) % 360
    const nextAngles: PoleAngles = { ...state.poleAngles, [limb]: angle }

    applyPoseToCharacter(character, state.bones, state.rootOffset)
    const tip = getLimbTipPosition(character, limb)
    const solution = tip ? solveTwoBoneIK(character, limb, tip, angle) : null

    if (!solution) {
      set({ poleAngles: nextAngles })
      return
    }

    set((current) => {
      const nextBones: BoneRotations = {
        ...current.bones,
        ...solution.rotations,
      }
      return {
        ...applyChange(current, nextBones, current.rootOffset),
        poleAngles: nextAngles,
      }
    })
  },

  setIkDragging: (isIkDragging) => set({ isIkDragging }),

  beginTransaction: () => {
    captureAnimationForManualEdit()
    set((state) =>
      state.transaction ? state : { transaction: snapshotOf(state) },
    )
  },

  endTransaction: () =>
    set((state) => {
      if (!state.transaction) {
        return state
      }

      const transaction = state.transaction
      if (snapshotsEqual(transaction, snapshotOf(state))) {
        return { transaction: null }
      }

      return {
        transaction: null,
        past: pushPast(state.past, transaction),
        future: [],
      }
    }),

  undo: () => {
    captureAnimationForManualEdit()
    set((state) => {
      if (state.past.length === 0) {
        return state
      }

      const previous = state.past[state.past.length - 1]
      const past = state.past.slice(0, -1)
      const future = [snapshotOf(state), ...state.future].slice(0, MAX_HISTORY)

      return {
        bones: previous.bones,
        rootOffset: previous.rootOffset,
        past,
        future,
        transaction: null,
      }
    })
  },

  redo: () => {
    captureAnimationForManualEdit()
    set((state) => {
      if (state.future.length === 0) {
        return state
      }

      const next = state.future[0]
      const future = state.future.slice(1)

      return {
        bones: next.bones,
        rootOffset: next.rootOffset,
        past: pushPast(state.past, snapshotOf(state)),
        future,
        transaction: null,
      }
    })
  },

  resetPose: () => {
    captureAnimationForManualEdit()
    set((state) => {
      const resetBones = cloneBones(state.defaults)
      const resetOffset: RootOffset = [0, 0, 0]

      if (
        snapshotsEqual(snapshotOf(state), {
          bones: resetBones,
          rootOffset: resetOffset,
        })
      ) {
        return state
      }

      return applyChange(state, resetBones, resetOffset)
    })
  },

  mirrorPose: () => {
    captureAnimationForManualEdit()
    set((state) => {
      const nextBones = mirrorBoneRotations(state.bones)
      const nextOffset: RootOffset = [
        -state.rootOffset[0],
        state.rootOffset[1],
        state.rootOffset[2],
      ]
      const nextSelected = state.selectedBone
        ? mirrorBoneName(state.selectedBone)
        : null

      return {
        ...applyChange(state, nextBones, nextOffset),
        selectedBone: nextSelected,
      }
    })
  },

  groundPose: () => {
    const character = useCharacterStore.getState().character
    if (!character) {
      return
    }

    captureAnimationForManualEdit()
    const state = get()
    applyPoseToCharacter(character, state.bones, state.rootOffset)
    const lowest = character.getLowestFootY()

    if (!Number.isFinite(lowest) || Math.abs(lowest) < 0.0005) {
      return
    }

    const nextOffset: RootOffset = [
      state.rootOffset[0],
      clampRoot(state.rootOffset[1] - lowest),
      state.rootOffset[2],
    ]

    set((current) => applyChange(current, current.bones, nextOffset))
  },
}))

usePoseStore.subscribe((state, previous) => {
  if (
    state.bones !== previous.bones ||
    state.rootOffset !== previous.rootOffset
  ) {
    saveStored(STORAGE_KEYS.pose, {
      bones: state.bones,
      rootOffset: state.rootOffset,
    })
  }
})

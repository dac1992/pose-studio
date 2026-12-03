import { create } from 'zustand'
import {
  buildFingerRotations,
  clampPercent,
  GESTURES,
  readFingerState,
  type FingerKey,
  type GestureId,
  type HandSide,
} from '../config/fingerGestures'
import { usePoseStore } from './usePoseStore'

function applyHand(
  hand: HandSide,
  curls: Record<FingerKey, number>,
  thumbSpread: number,
): void {
  usePoseStore
    .getState()
    .setBoneRotations(buildFingerRotations(hand, { curls, thumbSpread }))
}

type FingerStore = {
  hand: HandSide
  setHand: (hand: HandSide) => void
  setGesture: (gesture: GestureId) => void
  setCurl: (finger: FingerKey, value: number) => void
  setThumbSpread: (value: number) => void
  reset: () => void
}

export const useFingerStore = create<FingerStore>((set, get) => ({
  hand: 'Left',

  setHand: (hand) => set({ hand }),

  setGesture: (gesture) => {
    const definition = GESTURES.find((item) => item.id === gesture)
    if (!definition) {
      return
    }

    const hand = get().hand
    const pose = usePoseStore.getState()
    pose.beginTransaction()
    applyHand(hand, { ...definition.curls }, definition.thumbSpread)
    pose.endTransaction()
  },

  setCurl: (finger, value) => {
    const hand = get().hand
    const current = readFingerState(hand, usePoseStore.getState().bones)
    applyHand(
      hand,
      { ...current.curls, [finger]: clampPercent(value) },
      current.thumbSpread,
    )
  },

  setThumbSpread: (value) => {
    const hand = get().hand
    const current = readFingerState(hand, usePoseStore.getState().bones)
    applyHand(hand, current.curls, clampPercent(value))
  },

  reset: () => set({ hand: 'Left' }),
}))

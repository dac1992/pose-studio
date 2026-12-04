import { create } from 'zustand'

type AnimationState = {
  currentActionId: string | null
  isLoading: boolean
  isPlaying: boolean
  loop: boolean
  speed: number
  crossfade: number
  progress: number
  seekProgress: number
  seekNonce: number
  restartNonce: number
  error: string | null
  requestNonce: number
  playAction: (actionId: string) => void
  setLoaded: () => void
  setError: (message: string) => void
  pause: () => void
  togglePlay: () => void
  setLoop: (loop: boolean) => void
  setSpeed: (speed: number) => void
  setCrossfade: (seconds: number) => void
  seek: (progress: number) => void
  setProgress: (progress: number) => void
  reset: () => void
}

function clamp01(value: number): number {
  return Math.min(1, Math.max(0, value))
}

export const useAnimationStore = create<AnimationState>((set, get) => ({
  currentActionId: null,
  isLoading: false,
  isPlaying: false,
  loop: true,
  speed: 1,
  crossfade: 0.25,
  progress: 0,
  seekProgress: 0,
  seekNonce: 0,
  restartNonce: 0,
  error: null,
  requestNonce: 0,

  playAction: (actionId) =>
    set((state) => ({
      currentActionId: actionId,
      requestNonce: state.requestNonce + 1,
      isLoading: true,
      error: null,
      progress: 0,
    })),

  setLoaded: () =>
    set({ isLoading: false, isPlaying: true, error: null }),

  setError: (message) =>
    set({ isLoading: false, isPlaying: false, error: message }),

  pause: () => set({ isPlaying: false }),

  togglePlay: () => {
    const state = get()
    if (!state.currentActionId || state.isLoading) {
      return
    }
    if (!state.isPlaying && state.progress >= 0.999) {
      set({
        isPlaying: true,
        progress: 0,
        seekProgress: 0,
        restartNonce: state.restartNonce + 1,
      })
      return
    }
    set({ isPlaying: !state.isPlaying })
  },

  setLoop: (loop) => set({ loop }),
  setSpeed: (speed) => set({ speed }),
  setCrossfade: (seconds) => set({ crossfade: Math.min(0.5, Math.max(0, seconds)) }),

  seek: (progress) =>
    set((state) => ({
      progress: clamp01(progress),
      seekProgress: clamp01(progress),
      seekNonce: state.seekNonce + 1,
    })),

  setProgress: (progress) => set({ progress: clamp01(progress) }),

  reset: () =>
    set({
      currentActionId: null,
      isLoading: false,
      isPlaying: false,
      progress: 0,
      seekProgress: 0,
      seekNonce: 0,
      restartNonce: 0,
      error: null,
    }),
}))

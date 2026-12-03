import { create } from 'zustand'

export type ViewMode = 'perspective' | 'front' | 'side' | 'top'

type ViewState = {
  view: ViewMode
  gridVisible: boolean
  nonce: number
  setView: (view: ViewMode) => void
  resetView: () => void
  toggleGrid: () => void
}

export const useViewStore = create<ViewState>((set) => ({
  view: 'perspective',
  gridVisible: true,
  nonce: 0,
  setView: (view) => set((state) => ({ view, nonce: state.nonce + 1 })),
  resetView: () =>
    set((state) => ({ view: 'perspective', nonce: state.nonce + 1 })),
  toggleGrid: () => set((state) => ({ gridVisible: !state.gridVisible })),
}))

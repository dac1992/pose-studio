import { create } from 'zustand'
import type { CharacterObject, CharacterPresetId } from '../types/character'
import {
  CHARACTER_PRESET_LIST,
  DEFAULT_PRESET_ID,
} from '../three/character/presets'

const INITIAL_COLORS = Object.fromEntries(
  CHARACTER_PRESET_LIST.map((preset) => [preset.id, preset.color]),
) as Record<CharacterPresetId, string>

type CharacterState = {
  presetId: CharacterPresetId
  color: string
  colors: Record<CharacterPresetId, string>
  showFaceMarker: boolean
  character: CharacterObject | null
  setPreset: (presetId: CharacterPresetId) => void
  setColor: (color: string) => void
  setShowFaceMarker: (show: boolean) => void
  setCharacter: (character: CharacterObject | null) => void
}

export const useCharacterStore = create<CharacterState>((set) => ({
  presetId: DEFAULT_PRESET_ID,
  color: INITIAL_COLORS[DEFAULT_PRESET_ID],
  colors: INITIAL_COLORS,
  showFaceMarker: true,
  character: null,
  setPreset: (presetId) =>
    set((state) => ({ presetId, color: state.colors[presetId] })),
  setColor: (color) =>
    set((state) => ({
      color,
      colors: { ...state.colors, [state.presetId]: color },
    })),
  setShowFaceMarker: (showFaceMarker) => set({ showFaceMarker }),
  setCharacter: (character) => set({ character }),
}))

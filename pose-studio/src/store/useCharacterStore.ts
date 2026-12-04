import { create } from 'zustand'
import type { CharacterObject, CharacterPresetId } from '../types/character'
import {
  CHARACTER_PRESET_LIST,
  DEFAULT_PRESET_ID,
} from '../three/character/presets'
import {
  sanitizeStoredCharacter,
} from '../lib/serialization'
import {
  loadStored,
  saveStored,
  STORAGE_KEYS,
} from '../lib/storage'

const INITIAL_COLORS = Object.fromEntries(
  CHARACTER_PRESET_LIST.map((preset) => [preset.id, preset.color]),
) as Record<CharacterPresetId, string>

const storedCharacter = loadStored(
  STORAGE_KEYS.character,
  sanitizeStoredCharacter,
  null,
)

const initialPresetId = storedCharacter?.presetId ?? DEFAULT_PRESET_ID
const initialColors = storedCharacter?.colors ?? INITIAL_COLORS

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
  resetDefaults: () => void
}

export const useCharacterStore = create<CharacterState>((set) => ({
  presetId: initialPresetId,
  color: initialColors[initialPresetId],
  colors: initialColors,
  showFaceMarker: storedCharacter?.showFaceMarker ?? true,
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
  resetDefaults: () =>
    set({
      presetId: DEFAULT_PRESET_ID,
      color: INITIAL_COLORS[DEFAULT_PRESET_ID],
      colors: INITIAL_COLORS,
      showFaceMarker: true,
    }),
}))

useCharacterStore.subscribe((state, previous) => {
  if (
    state.presetId !== previous.presetId ||
    state.colors !== previous.colors ||
    state.showFaceMarker !== previous.showFaceMarker
  ) {
    saveStored(STORAGE_KEYS.character, {
      presetId: state.presetId,
      colors: state.colors,
      showFaceMarker: state.showFaceMarker,
    })
  }
})


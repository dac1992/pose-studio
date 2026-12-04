import { create } from 'zustand'
import type { AIConfig } from '../../shared/aiConfig'
import { EMPTY_AI_CONFIG } from '../../shared/aiConfig'
import { sanitizeAIConfig } from '../lib/ai/settings'
import {
  loadStored,
  saveStored,
  STORAGE_KEYS,
} from '../lib/storage'

const storedConfig = loadStored(
  STORAGE_KEYS.settings,
  sanitizeAIConfig,
  EMPTY_AI_CONFIG,
)

type SettingsState = {
  config: AIConfig
  setConfig: (config: AIConfig) => void
}

export const useSettingsStore = create<SettingsState>((set) => ({
  config: storedConfig,
  setConfig: (config) => set({ config }),
}))

useSettingsStore.subscribe((state, previous) => {
  if (state.config !== previous.config) {
    saveStored(STORAGE_KEYS.settings, state.config)
  }
})

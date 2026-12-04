import { create } from 'zustand'
import type { CharacterPresetId } from '../types/character'
import type { PoseSnapshot } from '../types/pose'
import {
  createSavedPose,
  sanitizeSavedPoseList,
  type SavedPose,
} from '../lib/serialization'
import {
  loadStored,
  saveStored,
  STORAGE_KEYS,
} from '../lib/storage'

const MAX_NAME_LENGTH = 40

export type SavePoseResult =
  | { kind: 'saved'; pose: SavedPose }
  | { kind: 'duplicate'; existing: SavedPose }
  | { kind: 'error'; message: string }

export type RenamePoseResult =
  | { kind: 'renamed' }
  | { kind: 'duplicate'; existing: SavedPose }
  | { kind: 'error'; message: string }

type SavedPoseState = {
  poses: SavedPose[]
  savePose: (
    name: string,
    pose: PoseSnapshot,
    sourcePresetId: CharacterPresetId,
    overwriteId?: string,
  ) => SavePoseResult
  renamePose: (id: string, name: string) => RenamePoseResult
  deletePose: (id: string) => void
}

function normalizeName(name: string): string {
  return name.trim().slice(0, MAX_NAME_LENGTH)
}

const storedPoses = loadStored(
  STORAGE_KEYS.savedPoses,
  sanitizeSavedPoseList,
  [],
)

export const useSavedPoseStore = create<SavedPoseState>((set, get) => ({
  poses: storedPoses,

  savePose: (name, pose, sourcePresetId, overwriteId) => {
    const normalized = normalizeName(name)
    if (!normalized) {
      return { kind: 'error', message: '请填写姿势名称' }
    }

    const duplicate = get().poses.find(
      (saved) =>
        saved.name === normalized && saved.id !== overwriteId,
    )
    if (duplicate) {
      return { kind: 'duplicate', existing: duplicate }
    }

    if (overwriteId) {
      const target = get().poses.find(
        (saved) => saved.id === overwriteId,
      )
      if (!target) {
        return { kind: 'error', message: '要覆盖的姿势不存在' }
      }
      const updated: SavedPose = {
        ...target,
        name: normalized,
        sourcePresetId,
        bones: { ...pose.bones },
        rootOffset: [
          pose.rootOffset[0],
          pose.rootOffset[1],
          pose.rootOffset[2],
        ],
        updatedAt: Date.now(),
      }
      set((state) => ({
        poses: state.poses.map((saved) =>
          saved.id === overwriteId ? updated : saved,
        ),
      }))
      return { kind: 'saved', pose: updated }
    }

    const saved = createSavedPose(normalized, pose, sourcePresetId)
    set((state) => ({ poses: [saved, ...state.poses] }))
    return { kind: 'saved', pose: saved }
  },

  renamePose: (id, name) => {
    const normalized = normalizeName(name)
    if (!normalized) {
      return { kind: 'error', message: '请填写姿势名称' }
    }
    const duplicate = get().poses.find(
      (saved) => saved.name === normalized && saved.id !== id,
    )
    if (duplicate) {
      return { kind: 'duplicate', existing: duplicate }
    }
    const target = get().poses.find((saved) => saved.id === id)
    if (!target) {
      return { kind: 'error', message: '姿势不存在' }
    }
    set((state) => ({
      poses: state.poses.map((saved) =>
        saved.id === id
          ? { ...saved, name: normalized, updatedAt: Date.now() }
          : saved,
      ),
    }))
    return { kind: 'renamed' }
  },

  deletePose: (id) =>
    set((state) => ({
      poses: state.poses.filter((saved) => saved.id !== id),
    })),
}))

useSavedPoseStore.subscribe((state, previous) => {
  if (state.poses !== previous.poses) {
    saveStored(STORAGE_KEYS.savedPoses, state.poses)
  }
})

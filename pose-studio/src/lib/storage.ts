const STORAGE_VERSION = 1

export const STORAGE_KEYS = {
  character: 'pose-studio:character',
  pose: 'pose-studio:pose',
  savedPoses: 'pose-studio:saved-poses',
  settings: 'pose-studio:settings',
} as const

type StorageEnvelope = {
  version: number
  value: unknown
}

export function loadStored<T>(
  key: string,
  parse: (value: unknown) => T | null,
  fallback: T,
): T {
  try {
    const raw = localStorage.getItem(key)
    if (!raw) {
      return fallback
    }
    const envelope = JSON.parse(raw) as Partial<StorageEnvelope>
    if (!envelope || envelope.version !== STORAGE_VERSION) {
      return fallback
    }
    return parse(envelope.value) ?? fallback
  } catch {
    return fallback
  }
}

export function saveStored<T>(key: string, value: T): void {
  try {
    const envelope: StorageEnvelope = {
      version: STORAGE_VERSION,
      value,
    }
    localStorage.setItem(key, JSON.stringify(envelope))
  } catch {
    // Quota or privacy mode — keep the app usable without persistence.
  }
}

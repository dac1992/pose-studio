import { useState } from 'react'
import { CHARACTER_PRESETS } from '../../three/character/presets'
import type { SavedPose } from '../../lib/serialization'
import type { RenamePoseResult } from '../../store/useSavedPoseStore'

type SavedPoseItemProps = {
  saved: SavedPose
  onLoad: (saved: SavedPose) => void
  onRename: (id: string, name: string) => RenamePoseResult
  onDelete: (id: string) => void
}

const SMALL_BUTTON =
  'rounded border border-white/10 px-1.5 py-0.5 text-[10px] text-zinc-400 transition hover:bg-white/5'

function formatDate(timestamp: number): string {
  return new Date(timestamp).toLocaleDateString('zh-CN', {
    month: '2-digit',
    day: '2-digit',
  })
}

export function SavedPoseItem({
  saved,
  onLoad,
  onRename,
  onDelete,
}: SavedPoseItemProps) {
  const [renaming, setRenaming] = useState(false)
  const [draft, setDraft] = useState(saved.name)
  const [error, setError] = useState('')
  const [deleting, setDeleting] = useState(false)

  function commitRename() {
    const result = onRename(saved.id, draft)
    if (result.kind === 'duplicate') {
      setError(`已有「${result.existing.name}」`)
      return
    }
    if (result.kind === 'error') {
      setError(result.message)
      return
    }
    setRenaming(false)
    setError('')
  }

  function cancelRename() {
    setRenaming(false)
    setDraft(saved.name)
    setError('')
  }

  return (
    <div className="rounded-md border border-white/5 bg-black/20 px-2 py-1.5">
      <div className="flex items-center justify-between gap-2">
        <span
          title={saved.name}
          className="truncate text-[11px] font-medium text-zinc-200"
        >
          {saved.name}
        </span>
        <span className="shrink-0 text-[9px] text-zinc-600">
          {CHARACTER_PRESETS[saved.sourcePresetId].label} ·{' '}
          {formatDate(saved.updatedAt)}
        </span>
      </div>

      {renaming ? (
        <div className="mt-1.5">
          <div className="flex gap-1">
            <input
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === 'Enter') {
                  commitRename()
                }
              }}
              aria-label={`重命名 ${saved.name}`}
              maxLength={40}
              autoFocus
              className="min-w-0 flex-1 rounded border border-white/10 bg-black/20 px-1.5 py-0.5 text-[10px] text-zinc-300 outline-none focus:border-cyan-400/50"
            />
            <button
              type="button"
              onClick={commitRename}
              className={SMALL_BUTTON}
            >
              确定
            </button>
            <button
              type="button"
              onClick={cancelRename}
              className={SMALL_BUTTON}
            >
              取消
            </button>
          </div>
          {error ? (
            <p className="mt-1 text-[10px] text-rose-400">{error}</p>
          ) : null}
        </div>
      ) : null}

      {deleting ? (
        <div className="mt-1.5 flex items-center gap-1.5">
          <span className="text-[10px] text-zinc-400">确认删除？</span>
          <button
            type="button"
            onClick={() => onDelete(saved.id)}
            className="rounded bg-rose-500/20 px-1.5 py-0.5 text-[10px] text-rose-200"
          >
            删除
          </button>
          <button
            type="button"
            onClick={() => setDeleting(false)}
            className={SMALL_BUTTON}
          >
            取消
          </button>
        </div>
      ) : null}

      <div className="mt-1.5 flex gap-1">
        <button
          type="button"
          onClick={() => onLoad(saved)}
          aria-label={`加载 ${saved.name}`}
          className={SMALL_BUTTON}
        >
          加载
        </button>
        <button
          type="button"
          onClick={() => {
            setRenaming(true)
            setDeleting(false)
          }}
          aria-label={`重命名 ${saved.name}`}
          className={SMALL_BUTTON}
        >
          重命名
        </button>
        <button
          type="button"
          onClick={() => {
            setDeleting(true)
            setRenaming(false)
          }}
          aria-label={`删除 ${saved.name}`}
          className={SMALL_BUTTON}
        >
          删除
        </button>
      </div>
    </div>
  )
}

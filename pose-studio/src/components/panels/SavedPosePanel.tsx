import { useState } from 'react'
import { captureAnimationForManualEdit } from '../../three/anim/animationBridge'
import { useCharacterStore } from '../../store/useCharacterStore'
import { usePoseStore } from '../../store/usePoseStore'
import { useSavedPoseStore } from '../../store/useSavedPoseStore'
import {
  scalePoseToPreset,
  type SavedPose,
} from '../../lib/serialization'
import { EmptyHint } from '../ui/EmptyHint'
import { SavedPoseItem } from './SavedPoseItem'

type Notice = {
  kind: 'idle' | 'success' | 'error'
  message: string
}

const SMALL_BUTTON =
  'rounded border border-white/10 px-1.5 py-0.5 text-[10px] text-zinc-400 transition hover:bg-white/5'

export function SavedPosePanel() {
  const poses = useSavedPoseStore((state) => state.poses)
  const savePose = useSavedPoseStore((state) => state.savePose)
  const renamePose = useSavedPoseStore((state) => state.renamePose)
  const deletePose = useSavedPoseStore((state) => state.deletePose)

  const presetId = useCharacterStore((state) => state.presetId)
  const resetDefaults = useCharacterStore(
    (state) => state.resetDefaults,
  )
  const resetPose = usePoseStore((state) => state.resetPose)
  const replacePose = usePoseStore((state) => state.replacePose)

  const [nameInput, setNameInput] = useState('')
  const [notice, setNotice] = useState<Notice>({
    kind: 'idle',
    message: '',
  })
  const [duplicate, setDuplicate] = useState<SavedPose | null>(null)
  const [resetConfirm, setResetConfirm] = useState(false)

  function handleSave(overwriteId?: string) {
    const name = nameInput.trim()
    if (!name) {
      setNotice({ kind: 'error', message: '请填写姿势名称' })
      return
    }

    captureAnimationForManualEdit()
    const pose = usePoseStore.getState()
    const result = savePose(
      name,
      { bones: pose.bones, rootOffset: pose.rootOffset },
      presetId,
      overwriteId,
    )

    if (result.kind === 'duplicate') {
      setDuplicate(result.existing)
      setNotice({
        kind: 'error',
        message: '已存在同名姿势，覆盖还是改名？',
      })
      return
    }
    if (result.kind === 'error') {
      setNotice({ kind: 'error', message: result.message })
      return
    }

    setDuplicate(null)
    setNameInput('')
    setNotice({
      kind: 'success',
      message: `已保存「${result.pose.name}」`,
    })
  }

  function handleLoad(saved: SavedPose) {
    captureAnimationForManualEdit()
    const scaled = scalePoseToPreset(
      saved,
      saved.sourcePresetId,
      presetId,
    )
    replacePose(scaled.bones, scaled.rootOffset)
    setNotice({
      kind: 'success',
      message: `已加载「${saved.name}」`,
    })
  }

  function handleResetDefaults() {
    captureAnimationForManualEdit()
    resetPose()
    resetDefaults()
    setResetConfirm(false)
    setNotice({
      kind: 'success',
      message: '已恢复默认，自定义姿势保留',
    })
  }

  return (
    <div>
      <div className="flex gap-1.5">
        <input
          value={nameInput}
          onChange={(event) => setNameInput(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Enter') {
              handleSave()
            }
          }}
          placeholder="姿势名称"
          aria-label="姿势名称"
          maxLength={40}
          spellCheck={false}
          className="min-w-0 flex-1 rounded-md border border-white/10 bg-black/20 px-2 py-1 text-[11px] text-zinc-300 outline-none focus:border-cyan-400/50"
        />
        <button
          type="button"
          onClick={() => handleSave()}
          className="shrink-0 rounded-md bg-cyan-500/90 px-2.5 py-1 text-[10px] font-semibold text-zinc-950 transition hover:bg-cyan-400"
        >
          保存当前姿势
        </button>
      </div>

      {duplicate ? (
        <div className="mt-1.5 flex items-center gap-1.5 rounded border border-amber-400/20 bg-amber-400/5 px-2 py-1">
          <span className="text-[10px] text-amber-300">
            已有「{duplicate.name}」
          </span>
          <button
            type="button"
            onClick={() => handleSave(duplicate.id)}
            className="ml-auto rounded bg-amber-400/20 px-1.5 py-0.5 text-[10px] text-amber-200"
          >
            覆盖
          </button>
          <button
            type="button"
            onClick={() => setDuplicate(null)}
            className="rounded border border-white/10 px-1.5 py-0.5 text-[10px] text-zinc-400"
          >
            改名
          </button>
        </div>
      ) : null}

      <div className="mt-2 space-y-1">
        {poses.length === 0 ? (
          <EmptyHint>还没有保存的姿势</EmptyHint>
        ) : (
          poses.map((saved) => (
            <SavedPoseItem
              key={saved.id}
              saved={saved}
              onLoad={handleLoad}
              onRename={renamePose}
              onDelete={deletePose}
            />
          ))
        )}
      </div>

      <div className="mt-2 border-t border-white/5 pt-2">
        {resetConfirm ? (
          <div className="flex items-center gap-1.5">
            <span className="text-[10px] text-zinc-400">
              清空当前姿势和角色设置？
            </span>
            <button
              type="button"
              onClick={handleResetDefaults}
              className="ml-auto rounded bg-rose-500/20 px-1.5 py-0.5 text-[10px] text-rose-200"
            >
              确认
            </button>
            <button
              type="button"
              onClick={() => setResetConfirm(false)}
              className={SMALL_BUTTON}
            >
              取消
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setResetConfirm(true)}
            className={SMALL_BUTTON}
          >
            恢复默认
          </button>
        )}
      </div>

      <div aria-live="polite" role="status">
        {notice.kind === 'success' ? (
          <p className="mt-1.5 text-[10px] text-emerald-400">
            {notice.message}
          </p>
        ) : null}
        {notice.kind === 'error' ? (
          <p className="mt-1.5 text-[10px] text-rose-400">
            {notice.message}
          </p>
        ) : null}
      </div>
    </div>
  )
}

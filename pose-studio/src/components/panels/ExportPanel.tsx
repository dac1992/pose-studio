import { useState } from 'react'
import {
  ACTION_CATEGORIES,
  ACTIONS,
} from '../../config/actions'
import { useCharacterStore } from '../../store/useCharacterStore'
import { captureAnimationForManualEdit } from '../../three/anim/animationBridge'
import { loadActionClip } from '../../three/anim/loadSourceAnimations'
import {
  buildCurrentPoseClip,
  toExportClip,
} from '../../three/export/animations'
import { exportCharacterGLB } from '../../three/export/exportGLB'

type ExportStatus =
  | { kind: 'idle' }
  | { kind: 'exporting' }
  | { kind: 'success'; message: string }
  | { kind: 'error'; message: string }

const ALL_ACTION_IDS = ACTIONS.map((action) => action.id)

function formatSize(bytes: number): string {
  if (bytes < 1024 * 1024) {
    return `${(bytes / 1024).toFixed(1)} KB`
  }
  return `${(bytes / 1024 / 1024).toFixed(2)} MB`
}

export function ExportPanel() {
  const character = useCharacterStore((state) => state.character)
  const showFaceMarker = useCharacterStore((state) => state.showFaceMarker)
  const [filename, setFilename] = useState('character-pose')
  const [selected, setSelected] = useState<Set<string>>(
    () => new Set(ALL_ACTION_IDS),
  )
  const [includeCurrentPose, setIncludeCurrentPose] = useState(true)
  const [includeFaceMarker, setIncludeFaceMarker] = useState(showFaceMarker)
  const [status, setStatus] = useState<ExportStatus>({ kind: 'idle' })

  const exporting = status.kind === 'exporting'
  const disabled = !character || exporting

  function toggleAction(actionId: string) {
    setSelected((current) => {
      const next = new Set(current)
      if (next.has(actionId)) {
        next.delete(actionId)
      } else {
        next.add(actionId)
      }
      return next
    })
  }

  async function handleExport() {
    if (!character) {
      setStatus({ kind: 'error', message: '角色尚未加载完成' })
      return
    }

    setStatus({ kind: 'exporting' })
    const faceVisible = showFaceMarker

    try {
      captureAnimationForManualEdit()

      const chosenActions = ACTIONS.filter((action) =>
        selected.has(action.id),
      )
      const clips = await Promise.all(
        chosenActions.map((action) => loadActionClip(character, action)),
      )
      const exportClips = clips.map(toExportClip)
      if (includeCurrentPose) {
        exportClips.push(buildCurrentPoseClip(character))
      }

      character.setFaceMarkerVisible(includeFaceMarker)
      const result = await exportCharacterGLB(
        character.root,
        filename,
        { animations: exportClips },
      )

      setStatus({
        kind: 'success',
        message: `已导出 ${result.savedName}（${result.animationCount} 个动作，${formatSize(result.size)}）`,
      })
    } catch (error) {
      setStatus({
        kind: 'error',
        message: error instanceof Error ? error.message : '导出失败，请重试',
      })
    } finally {
      character.setFaceMarkerVisible(faceVisible)
    }
  }

  return (
    <div>
      <label className="block text-[11px] text-zinc-500">
        文件名
        <input
          value={filename}
          onChange={(event) => setFilename(event.target.value)}
          disabled={exporting}
          spellCheck={false}
          className="mt-1 w-full rounded-md border border-white/10 bg-black/20 px-2.5 py-1.5 text-[11px] text-zinc-300 outline-none focus:border-cyan-400/50 disabled:opacity-60"
        />
      </label>

      <label className="mt-2 flex items-center gap-2 text-[11px] text-zinc-400">
        <input
          type="checkbox"
          checked={includeCurrentPose}
          onChange={(event) =>
            setIncludeCurrentPose(event.target.checked)
          }
          disabled={exporting}
          className="accent-cyan-400"
        />
        包含当前姿势（CurrentPose）
      </label>

      <label className="mt-1 flex items-center gap-2 text-[11px] text-zinc-400">
        <input
          type="checkbox"
          checked={includeFaceMarker}
          onChange={(event) =>
            setIncludeFaceMarker(event.target.checked)
          }
          disabled={exporting}
          className="accent-cyan-400"
        />
        包含面部朝向块
      </label>

      <div className="mt-3 flex items-center justify-between">
        <span className="text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
          动作片段
        </span>
        <span className="text-[10px] text-zinc-600">
          已选 {selected.size}/{ACTIONS.length}
        </span>
      </div>

      <div className="mt-1 flex gap-1">
        <button
          type="button"
          onClick={() => setSelected(new Set(ALL_ACTION_IDS))}
          disabled={exporting}
          className="rounded border border-white/10 px-1.5 py-0.5 text-[10px] text-zinc-400 transition hover:bg-white/5 disabled:opacity-40"
        >
          全选
        </button>
        <button
          type="button"
          onClick={() => setSelected(new Set())}
          disabled={exporting}
          className="rounded border border-white/10 px-1.5 py-0.5 text-[10px] text-zinc-400 transition hover:bg-white/5 disabled:opacity-40"
        >
          全不选
        </button>
      </div>

      <div className="mt-1 max-h-48 space-y-1 overflow-y-auto rounded-md border border-white/5 bg-black/20 p-1.5">
        {ACTION_CATEGORIES.map((category) => {
          const actions = ACTIONS.filter(
            (action) => action.category === category,
          )
          if (actions.length === 0) {
            return null
          }
          return (
            <div key={category}>
              <div className="px-1 text-[9px] text-zinc-600">
                {category}
              </div>
              {actions.map((action) => (
                <label
                  key={action.id}
                  className="flex cursor-pointer items-center gap-1.5 rounded px-1 py-0.5 text-[10px] text-zinc-400 hover:bg-white/5"
                >
                  <input
                    type="checkbox"
                    checked={selected.has(action.id)}
                    onChange={() => toggleAction(action.id)}
                    disabled={exporting}
                    className="accent-cyan-400"
                  />
                  <span>{action.label}</span>
                  <span className="ml-auto font-mono text-[9px] text-zinc-600">
                    {action.loop ? 'loop' : 'once'}
                  </span>
                </label>
              ))}
            </div>
          )
        })}
      </div>

      <p className="mt-2 text-[10px] leading-relaxed text-zinc-500">
        导出角色网格、Mixamo 兼容骨架、材质、选中的动作片段与当前姿势。
        单位为米，Y 轴向上；当前姿势导出为 1 帧 CurrentPose。
      </p>

      <button
        type="button"
        onClick={handleExport}
        disabled={disabled}
        className="mt-2 w-full rounded-md bg-cyan-500 px-3 py-2 text-xs font-semibold text-zinc-950 transition hover:bg-cyan-400 disabled:cursor-not-allowed disabled:bg-cyan-500/20 disabled:text-cyan-200/40"
      >
        {exporting ? '正在导出…' : '导出 GLB'}
      </button>

      <div aria-live="polite" role="status">
        {status.kind === 'success' ? (
          <p className="mt-2 text-[11px] text-emerald-400">
            {status.message}
          </p>
        ) : null}
        {status.kind === 'error' ? (
          <p className="mt-2 text-[11px] text-rose-400">
            {status.message}
          </p>
        ) : null}
      </div>
    </div>
  )
}

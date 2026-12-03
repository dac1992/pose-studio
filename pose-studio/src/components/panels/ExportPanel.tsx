import { useState } from 'react'
import { useCharacterStore } from '../../store/useCharacterStore'
import { exportCharacterGLB } from '../../three/export/exportGLB'

type ExportStatus =
  | { kind: 'idle' }
  | { kind: 'exporting' }
  | { kind: 'success'; message: string }
  | { kind: 'error'; message: string }

export function ExportPanel() {
  const character = useCharacterStore((state) => state.character)
  const showFaceMarker = useCharacterStore((state) => state.showFaceMarker)
  const [filename, setFilename] = useState('character-pose')
  const [status, setStatus] = useState<ExportStatus>({ kind: 'idle' })

  const exporting = status.kind === 'exporting'
  const disabled = !character || exporting

  async function handleExport() {
    if (!character) {
      setStatus({ kind: 'error', message: '角色尚未加载完成' })
      return
    }

    setStatus({ kind: 'exporting' })
    try {
      const savedName = await exportCharacterGLB(character.root, filename)
      setStatus({ kind: 'success', message: `已导出 ${savedName}` })
    } catch (error) {
      setStatus({
        kind: 'error',
        message: error instanceof Error ? error.message : '导出失败，请重试',
      })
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

      <p className="mt-2 text-[10px] leading-relaxed text-zinc-500">
        包含角色网格、Mixamo 兼容骨架、材质
        {showFaceMarker ? '与面部朝向块' : ''}。单位为米，Y 轴向上。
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
          <p className="mt-2 text-[11px] text-emerald-400">{status.message}</p>
        ) : null}
        {status.kind === 'error' ? (
          <p className="mt-2 text-[11px] text-rose-400">{status.message}</p>
        ) : null}
      </div>
    </div>
  )
}

import { ACTIONS } from '../../config/actions'
import { useAnimationStore } from '../../store/useAnimationStore'

const ghostButtonClass =
  'flex h-8 items-center justify-center rounded-md border border-white/10 bg-white/[0.03] px-2 text-[11px] text-zinc-400 transition hover:bg-white/[0.07] disabled:cursor-not-allowed disabled:opacity-40'

export function PlaybackBar() {
  const currentActionId = useAnimationStore(
    (state) => state.currentActionId,
  )
  const isLoading = useAnimationStore((state) => state.isLoading)
  const isPlaying = useAnimationStore((state) => state.isPlaying)
  const loop = useAnimationStore((state) => state.loop)
  const speed = useAnimationStore((state) => state.speed)
  const crossfade = useAnimationStore((state) => state.crossfade)
  const progress = useAnimationStore((state) => state.progress)
  const error = useAnimationStore((state) => state.error)
  const togglePlay = useAnimationStore((state) => state.togglePlay)
  const setLoop = useAnimationStore((state) => state.setLoop)
  const setSpeed = useAnimationStore((state) => state.setSpeed)
  const setCrossfade = useAnimationStore((state) => state.setCrossfade)
  const seek = useAnimationStore((state) => state.seek)

  const action = ACTIONS.find((item) => item.id === currentActionId)
  const disabled = !action || isLoading || Boolean(error)

  return (
    <footer className="flex h-14 shrink-0 items-center gap-3 border-t border-white/10 bg-[#101014] px-4">
      <button
        type="button"
        onClick={togglePlay}
        disabled={disabled}
        className={ghostButtonClass}
        aria-label={isPlaying ? '暂停' : '播放'}
      >
        {isPlaying ? (
          <svg viewBox="0 0 24 24" className="h-4 w-4" fill="currentColor">
            <path d="M6 5h4v14H6zM14 5h4v14h-4z" />
          </svg>
        ) : (
          <svg viewBox="0 0 24 24" className="h-4 w-4" fill="currentColor">
            <path d="M8 5v14l11-7z" />
          </svg>
        )}
      </button>

      <button
        type="button"
        onClick={() => setLoop(!loop)}
        aria-pressed={loop}
        className={`${ghostButtonClass} ${
          loop ? 'border-cyan-400/40 bg-cyan-400/10 text-cyan-300' : ''
        }`}
      >
        循环
      </button>

      <span className="w-24 shrink-0 truncate text-xs text-zinc-400">
        {action ? (isLoading ? '加载中…' : action.label) : '未选择动作'}
      </span>

      <input
        type="range"
        min={0}
        max={1}
        step={0.001}
        value={progress}
        onChange={(event) => seek(Number(event.target.value))}
        disabled={disabled}
        aria-label="动作进度"
        className="min-w-0 flex-1 accent-cyan-400 disabled:opacity-40"
      />

      <span className="w-9 shrink-0 text-right font-mono text-[10px] text-zinc-500">
        {Math.round(progress * 100)}%
      </span>

      <label className="flex items-center gap-1.5 text-[11px] text-zinc-500">
        速度
        <select
          value={String(speed)}
          onChange={(event) => setSpeed(Number(event.target.value))}
          className="rounded border border-white/10 bg-white/[0.03] px-1.5 py-1 text-[11px] text-zinc-300"
        >
          <option value="0.5">0.5x</option>
          <option value="1">1x</option>
          <option value="1.5">1.5x</option>
          <option value="2">2x</option>
        </select>
      </label>

      <label className="flex items-center gap-1.5 text-[11px] text-zinc-500">
        混合
        <input
          type="range"
          min={0}
          max={0.5}
          step={0.05}
          value={crossfade}
          onChange={(event) =>
            setCrossfade(Number(event.target.value))
          }
          aria-label="动作混合时长"
          className="w-20 accent-cyan-400"
        />
        <span className="w-9 font-mono text-[10px] text-zinc-500">
          {crossfade.toFixed(2)}s
        </span>
      </label>
    </footer>
  )
}

const ghostButtonClass =
  'flex h-8 w-8 items-center justify-center rounded-md border border-white/10 bg-white/[0.03] text-zinc-500 disabled:cursor-not-allowed disabled:opacity-50'

export function PlaybackBar() {
  return (
    <footer className="flex h-14 shrink-0 items-center gap-4 border-t border-white/10 bg-[#101014] px-4">
      <div className="flex items-center gap-2">
        <button type="button" disabled className={ghostButtonClass} aria-label="播放">
          <svg viewBox="0 0 24 24" className="h-4 w-4" fill="currentColor">
            <path d="M8 5v14l11-7z" />
          </svg>
        </button>
        <button type="button" disabled className={ghostButtonClass} aria-label="循环">
          <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8">
            <path d="M17 2l4 4-4 4" />
            <path d="M3 11V9a4 4 0 0 1 4-4h14" />
            <path d="M7 22l-4-4 4-4" />
            <path d="M21 13v2a4 4 0 0 1-4 4H3" />
          </svg>
        </button>
      </div>

      <span className="w-20 shrink-0 text-xs text-zinc-400">未选择动作</span>

      <div
        className="relative h-1 flex-1 rounded-full bg-white/10"
        role="progressbar"
        aria-label="动作进度"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={0}
      >
        <div className="absolute inset-y-0 left-0 w-0 rounded-full bg-cyan-400/60" />
      </div>

      <label className="flex items-center gap-2 text-[11px] text-zinc-500">
        速度
        <select
          disabled
          defaultValue="1"
          className="rounded border border-white/10 bg-white/[0.03] px-2 py-1 text-[11px] text-zinc-400"
        >
          <option value="0.5">0.5x</option>
          <option value="1">1x</option>
          <option value="1.5">1.5x</option>
          <option value="2">2x</option>
        </select>
      </label>

      <label className="flex items-center gap-2 text-[11px] text-zinc-500">
        混合
        <input
          type="range"
          min={0}
          max={0.5}
          step={0.05}
          defaultValue={0.25}
          disabled
          aria-label="动作混合时长"
          className="w-20 accent-cyan-400 disabled:opacity-40"
        />
        <span className="w-9 font-mono text-[10px] text-zinc-500">0.25s</span>
      </label>
    </footer>
  )
}

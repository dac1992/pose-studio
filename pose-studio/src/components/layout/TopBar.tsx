import { CHARACTER_PRESETS } from '../../three/character/presets'
import { useCharacterStore } from '../../store/useCharacterStore'

const iconButtonClass =
  'flex h-8 w-8 items-center justify-center rounded-md text-zinc-400 transition hover:bg-white/5 hover:text-zinc-200 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-transparent'

type TopBarProps = {
  onOpenSettings: () => void
}

export function TopBar({ onOpenSettings }: TopBarProps) {
  const presetId = useCharacterStore((state) => state.presetId)
  const color = useCharacterStore((state) => state.color)
  const preset = CHARACTER_PRESETS[presetId]

  return (
    <header className="flex h-12 shrink-0 items-center justify-between border-b border-white/10 bg-[#101014] px-4">
      <div className="flex items-center gap-3">
        <div className="flex h-7 w-7 items-center justify-center rounded-md bg-gradient-to-br from-cyan-400 to-blue-600 text-[13px] font-bold text-white">
          姿
        </div>
        <h1 className="text-sm font-semibold tracking-wide">人形姿势工坊</h1>
      </div>

      <div className="flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs text-zinc-300">
        <span
          className="h-1.5 w-1.5 rounded-full"
          style={{ backgroundColor: color }}
        />
        {preset.label} · {preset.height.toFixed(2)}m
      </div>

      <div className="flex items-center gap-1">
        <button
          type="button"
          onClick={onOpenSettings}
          className={iconButtonClass}
          aria-label="API 设置"
          title="API 设置"
        >
          <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8">
            <circle cx="12" cy="12" r="3" />
            <path d="M19.4 15a1.7 1.7 0 0 0 .34 1.87l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.7 1.7 0 0 0-1.87-.34 1.7 1.7 0 0 0-1 1.55V21a2 2 0 1 1-4 0v-.09a1.7 1.7 0 0 0-1.1-1.55 1.7 1.7 0 0 0-1.88.34l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.7 1.7 0 0 0 .34-1.87 1.7 1.7 0 0 0-1.55-1H3a2 2 0 1 1 0-4h.09a1.7 1.7 0 0 0 1.55-1.1 1.7 1.7 0 0 0-.34-1.88l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.7 1.7 0 0 0 1.87.34h.05a1.7 1.7 0 0 0 1-1.55V3a2 2 0 1 1 4 0v.09a1.7 1.7 0 0 0 1 1.55 1.7 1.7 0 0 0 1.88-.34l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.7 1.7 0 0 0-.34 1.87v.05a1.7 1.7 0 0 0 1.55 1H21a2 2 0 1 1 0 4h-.09a1.7 1.7 0 0 0-1.55 1Z" />
          </svg>
        </button>
        <button
          type="button"
          className={iconButtonClass}
          aria-label="帮助"
          title="暂未开放"
          disabled
        >
          <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8">
            <circle cx="12" cy="12" r="9" />
            <path d="M9.5 9a2.6 2.6 0 0 1 5.1.7c0 1.8-2.6 2.1-2.6 3.8" />
            <path d="M12 17h.01" />
          </svg>
        </button>
      </div>
    </header>
  )
}

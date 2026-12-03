import { useViewStore } from '../../store/useViewStore'

const VIEWS = [
  { id: 'front', label: '前' },
  { id: 'side', label: '侧' },
  { id: 'top', label: '顶' },
  { id: 'perspective', label: '透视' },
] as const

const baseButton =
  'rounded px-2 py-1 text-[10px] font-medium transition disabled:cursor-not-allowed disabled:opacity-40'

export function ViewControls() {
  const view = useViewStore((state) => state.view)
  const gridVisible = useViewStore((state) => state.gridVisible)
  const setView = useViewStore((state) => state.setView)
  const resetView = useViewStore((state) => state.resetView)
  const toggleGrid = useViewStore((state) => state.toggleGrid)

  return (
    <div className="absolute left-3 top-3 z-10 flex items-center gap-0.5 rounded-md border border-white/10 bg-black/40 p-1 backdrop-blur-sm">
      {VIEWS.map((item) => (
        <button
          key={item.id}
          type="button"
          onClick={() => setView(item.id)}
          aria-pressed={view === item.id}
          className={`${baseButton} ${
            view === item.id
              ? 'bg-cyan-400/20 text-cyan-300'
              : 'text-zinc-400 hover:bg-white/10 hover:text-zinc-200'
          }`}
        >
          {item.label}
        </button>
      ))}
      <span className="mx-0.5 h-4 w-px bg-white/10" />
      <button
        type="button"
        onClick={resetView}
        className={`${baseButton} text-zinc-400 hover:bg-white/10 hover:text-zinc-200`}
        title="重置视角"
      >
        重置视角
      </button>
      <button
        type="button"
        onClick={toggleGrid}
        aria-pressed={gridVisible}
        className={`${baseButton} ${
          gridVisible
            ? 'bg-white/10 text-zinc-200'
            : 'text-zinc-500 hover:bg-white/10'
        }`}
      >
        网格
      </button>
    </div>
  )
}

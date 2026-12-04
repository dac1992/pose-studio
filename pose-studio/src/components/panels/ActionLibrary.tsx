import {
  ACTION_CATEGORIES,
  ACTIONS,
} from '../../config/actions'
import { useAnimationStore } from '../../store/useAnimationStore'

export function ActionLibrary() {
  const currentActionId = useAnimationStore(
    (state) => state.currentActionId,
  )
  const isLoading = useAnimationStore((state) => state.isLoading)
  const isPlaying = useAnimationStore((state) => state.isPlaying)
  const error = useAnimationStore((state) => state.error)
  const playAction = useAnimationStore((state) => state.playAction)

  return (
    <div className="space-y-3">
      {ACTION_CATEGORIES.map((category) => {
        const actions = ACTIONS.filter(
          (action) => action.category === category,
        )
        if (actions.length === 0) {
          return null
        }

        return (
          <div key={category}>
            <div className="mb-1 text-[10px] text-zinc-600">
              {category}
            </div>
            <div className="space-y-1">
              {actions.map((action) => {
                const active = currentActionId === action.id
                const loading = active && isLoading
                return (
                  <button
                    key={action.id}
                    type="button"
                    onClick={() => playAction(action.id)}
                    aria-pressed={active}
                    className={`flex w-full items-center justify-between gap-2 rounded-md border px-2.5 py-1.5 text-left text-[11px] transition ${
                      active
                        ? 'border-cyan-400/60 bg-cyan-400/10 text-cyan-300'
                        : 'border-white/10 bg-white/[0.03] text-zinc-400 hover:bg-white/[0.07]'
                    }`}
                  >
                    <span>{action.label}</span>
                    <span className="text-[9px] text-zinc-500">
                      {loading
                        ? '加载中…'
                        : active
                          ? isPlaying
                            ? '播放中'
                            : '已暂停'
                          : ''}
                    </span>
                  </button>
                )
              })}
            </div>
          </div>
        )
      })}

      {error ? (
        <p className="text-[10px] leading-relaxed text-rose-400">
          {error}
        </p>
      ) : null}

      <p className="text-[10px] leading-relaxed text-zinc-600">
        CC0 · Quaternius Universal Animation Library
      </p>
    </div>
  )
}

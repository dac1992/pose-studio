import { CHARACTER_PRESET_LIST } from '../../three/character/presets'
import { useCharacterStore } from '../../store/useCharacterStore'

function Silhouette({ color }: { color: string }) {
  return (
    <svg viewBox="0 0 24 32" className="h-8 w-6 shrink-0" aria-hidden="true">
      <circle cx="12" cy="6" r="4.2" fill={color} />
      <path
        d="M12 11.5c4 0 6.5 2.6 7 6.5l.8 6h-4l-.6 7h-2.4l-.5-6h-.6l-.5 6H9.8l-.6-7h-4l.8-6c.5-3.9 3-6.5 7-6.5Z"
        fill={color}
      />
    </svg>
  )
}

export function CharacterPanel() {
  const presetId = useCharacterStore((state) => state.presetId)
  const colors = useCharacterStore((state) => state.colors)
  const setPreset = useCharacterStore((state) => state.setPreset)

  return (
    <div className="grid grid-cols-2 gap-2">
      {CHARACTER_PRESET_LIST.map((preset) => {
        const active = preset.id === presetId
        const color = colors[preset.id]
        return (
          <button
            key={preset.id}
            type="button"
            onClick={() => setPreset(preset.id)}
            aria-pressed={active}
            aria-label={`${preset.label} ${preset.height.toFixed(2)}m`}
            className={`flex items-center gap-2 rounded-md border px-2.5 py-2 text-left transition ${
              active
                ? 'border-cyan-400/60 bg-cyan-400/10'
                : 'border-white/10 bg-white/[0.03] hover:border-white/20 hover:bg-white/[0.06]'
            }`}
          >
            <Silhouette color={color} />
            <span className="min-w-0">
              <span className="flex items-center gap-1.5 text-xs font-medium text-zinc-200">
                <span
                  className="h-1.5 w-1.5 rounded-full"
                  style={{ backgroundColor: color }}
                />
                {preset.label}
              </span>
              <span className="block text-[10px] text-zinc-500">
                {preset.height.toFixed(2)}m
              </span>
            </span>
          </button>
        )
      })}
    </div>
  )
}

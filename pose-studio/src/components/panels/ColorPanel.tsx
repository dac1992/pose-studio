import { useEffect, useState } from 'react'
import { CHARACTER_PRESET_LIST } from '../../three/character/presets'
import { useCharacterStore } from '../../store/useCharacterStore'

const HEX_COLOR = /^#[0-9a-fA-F]{6}$/

export function ColorPanel() {
  const color = useCharacterStore((state) => state.color)
  const setColor = useCharacterStore((state) => state.setColor)
  const [draft, setDraft] = useState(color)

  useEffect(() => {
    setDraft(color)
  }, [color])

  function commitDraft() {
    if (HEX_COLOR.test(draft)) {
      setColor(draft.toLowerCase())
    } else {
      setDraft(color)
    }
  }

  return (
    <div>
      <div className="flex items-center gap-2">
        <label className="relative h-8 w-8 shrink-0 cursor-pointer overflow-hidden rounded-md border border-white/20">
          <span
            className="block h-full w-full"
            style={{ backgroundColor: color }}
          />
          <input
            type="color"
            value={color}
            onChange={(event) => setColor(event.target.value)}
            aria-label="选择角色颜色"
            className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
          />
        </label>
        <input
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          onBlur={commitDraft}
          onKeyDown={(event) => {
            if (event.key === 'Enter') {
              commitDraft()
            }
          }}
          aria-label="颜色 HEX 值"
          spellCheck={false}
          className="w-full rounded-md border border-white/10 bg-black/20 px-2.5 py-1.5 font-mono text-[11px] uppercase text-zinc-300 outline-none focus:border-cyan-400/50"
        />
      </div>

      <div className="mt-2 flex items-center gap-1.5">
        {CHARACTER_PRESET_LIST.map((preset) => (
          <button
            key={preset.id}
            type="button"
            onClick={() => setColor(preset.color)}
            aria-label={`使用${preset.label}的默认颜色`}
            title={preset.color}
            className="h-5 w-5 rounded-full border border-white/20 transition hover:scale-110"
            style={{ backgroundColor: preset.color }}
          />
        ))}
      </div>
    </div>
  )
}

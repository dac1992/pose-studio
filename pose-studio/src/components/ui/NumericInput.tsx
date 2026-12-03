import { useEffect, useState } from 'react'

type NumericInputProps = {
  value: number
  label: string
  min?: number
  max?: number
  step?: number
  onBegin?: () => void
  onEnd?: () => void
  onCommit: (value: number) => void
}

function format(value: number): string {
  return Number(value.toFixed(3)).toString()
}

function clamp(value: number, min?: number, max?: number): number {
  return Math.min(max ?? Number.POSITIVE_INFINITY, Math.max(min ?? -Infinity, value))
}

export function NumericInput({
  value,
  label,
  min,
  max,
  step,
  onBegin,
  onEnd,
  onCommit,
}: NumericInputProps) {
  const [draft, setDraft] = useState(format(value))
  const [focused, setFocused] = useState(false)

  useEffect(() => {
    if (!focused) {
      setDraft(format(value))
    }
  }, [value, focused])

  function commit(nextDraft = draft) {
    const parsed = Number(nextDraft)
    if (!Number.isFinite(parsed)) {
      setDraft(format(value))
      return
    }
    const next = clamp(parsed, min, max)
    onCommit(next)
    setDraft(format(next))
  }

  return (
    <input
      type="number"
      inputMode="decimal"
      value={draft}
      min={min}
      max={max}
      step={step}
      aria-label={label}
      onFocus={() => {
        setFocused(true)
        onBegin?.()
      }}
      onChange={(event) => {
        const nextDraft = event.target.value
        setDraft(nextDraft)
        const parsed = Number(nextDraft)
        if (Number.isFinite(parsed)) {
          onCommit(clamp(parsed, min, max))
        }
      }}
      onBlur={() => {
        commit()
        setFocused(false)
        onEnd?.()
      }}
      onKeyDown={(event) => {
        if (event.key === 'Enter') {
          commit()
          event.currentTarget.blur()
        }
      }}
      className="w-full rounded border border-white/10 bg-black/30 px-1.5 py-1 text-center font-mono text-[10px] text-zinc-300 outline-none focus:border-cyan-400/50"
    />
  )
}

import { useEffect } from 'react'
import {
  FINGER_KEYS,
  FINGER_LABELS,
  GESTURES,
  readFingerState,
} from '../../config/fingerGestures'
import { useCharacterStore } from '../../store/useCharacterStore'
import { useFingerStore } from '../../store/useFingerStore'
import { usePoseStore } from '../../store/usePoseStore'

const buttonBase =
  'rounded-md border px-1.5 py-1 text-[10px] transition disabled:cursor-not-allowed disabled:opacity-40'

export function FingerPanel() {
  const presetId = useCharacterStore((state) => state.presetId)
  const character = useCharacterStore((state) => state.character)
  const hand = useFingerStore((state) => state.hand)
  const poseBones = usePoseStore((state) => state.bones)
  const setHand = useFingerStore((state) => state.setHand)
  const setGesture = useFingerStore((state) => state.setGesture)
  const setCurl = useFingerStore((state) => state.setCurl)
  const setThumbSpread = useFingerStore((state) => state.setThumbSpread)
  const reset = useFingerStore((state) => state.reset)
  const beginTransaction = usePoseStore((state) => state.beginTransaction)
  const endTransaction = usePoseStore((state) => state.endTransaction)

  useEffect(() => {
    reset()
  }, [presetId, reset])

  if (!character) {
    return <p className="text-[11px] text-zinc-500">角色加载中…</p>
  }

  const handLabel = hand === 'Left' ? '左手' : '右手'
  const sideLabel = hand === 'Left' ? '左' : '右'
  const derived = readFingerState(hand, poseBones)
  const activeGesture =
    GESTURES.find(
      (gesture) =>
        gesture.thumbSpread === derived.thumbSpread &&
        FINGER_KEYS.every(
          (finger) => gesture.curls[finger] === derived.curls[finger],
        ),
    )?.id ?? null

  return (
    <div className="space-y-2">
      <div className="grid grid-cols-2 gap-1">
        {(['Left', 'Right'] as const).map((side) => (
          <button
            key={side}
            type="button"
            onClick={() => setHand(side)}
            aria-pressed={hand === side}
            className={`${buttonBase} ${
              hand === side
                ? 'border-cyan-400/60 bg-cyan-400/10 text-cyan-300'
                : 'border-white/10 bg-white/[0.03] text-zinc-400 hover:bg-white/[0.07]'
            }`}
          >
            {side === 'Left' ? '左手' : '右手'}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-3 gap-1">
        {GESTURES.map((gesture) => (
          <button
            key={gesture.id}
            type="button"
            onClick={() => setGesture(gesture.id)}
            aria-pressed={activeGesture === gesture.id}
            className={`${buttonBase} ${
              activeGesture === gesture.id
                ? 'border-cyan-400/60 bg-cyan-400/10 text-cyan-300'
                : 'border-white/10 bg-white/[0.03] text-zinc-400 hover:bg-white/[0.07]'
            }`}
          >
            {gesture.label}
          </button>
        ))}
      </div>

      <div className="space-y-1">
        {FINGER_KEYS.map((finger) => (
          <div key={finger} className="flex items-center gap-2">
            <span className="w-10 shrink-0 text-[10px] text-zinc-500">
              {FINGER_LABELS[finger]}
            </span>
            <input
              type="range"
              min={0}
              max={100}
              step={1}
              value={derived.curls[finger]}
              aria-label={`${sideLabel}手${FINGER_LABELS[finger]}弯曲`}
              onChange={(event) =>
                setCurl(finger, Number(event.target.value))
              }
              onPointerDown={beginTransaction}
              onPointerUp={endTransaction}
              onPointerCancel={endTransaction}
              className="min-w-0 flex-1 accent-cyan-400"
            />
            <span className="w-6 shrink-0 text-right font-mono text-[9px] text-zinc-500">
              {derived.curls[finger]}
            </span>
          </div>
        ))}

        <div className="flex items-center gap-2">
          <span className="w-10 shrink-0 text-[10px] text-zinc-500">
            拇指张开
          </span>
          <input
            type="range"
            min={0}
            max={100}
            step={1}
            value={derived.thumbSpread}
            aria-label={`${sideLabel}手拇指张开`}
            onChange={(event) =>
              setThumbSpread(Number(event.target.value))
            }
            onPointerDown={beginTransaction}
            onPointerUp={endTransaction}
            onPointerCancel={endTransaction}
            className="min-w-0 flex-1 accent-cyan-400"
          />
          <span className="w-6 shrink-0 text-right font-mono text-[9px] text-zinc-500">
            {derived.thumbSpread}
          </span>
        </div>
        <p className="text-[10px] leading-relaxed text-zinc-500">
          当前：{handLabel}
        </p>
      </div>
    </div>
  )
}

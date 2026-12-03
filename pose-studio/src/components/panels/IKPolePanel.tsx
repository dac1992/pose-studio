import { LIMB_LIST } from '../../config/limbs'
import { usePoseStore } from '../../store/usePoseStore'

export function IKPolePanel() {
  const poleAngles = usePoseStore((state) => state.poleAngles)
  const setPoleAngle = usePoseStore((state) => state.setPoleAngle)
  const beginTransaction = usePoseStore((state) => state.beginTransaction)
  const endTransaction = usePoseStore((state) => state.endTransaction)

  return (
    <div className="space-y-1.5">
      {LIMB_LIST.map((limb) => (
        <div key={limb.id} className="flex items-center gap-2">
          <span className="w-7 shrink-0 text-[10px] text-zinc-500">
            {limb.label}
          </span>
          <input
            type="range"
            min={0}
            max={360}
            step={5}
            value={poleAngles[limb.id]}
            aria-label={`${limb.label} 极向量`}
            onChange={(event) =>
              setPoleAngle(limb.id, Number(event.target.value))
            }
            onPointerDown={beginTransaction}
            onPointerUp={endTransaction}
            onPointerCancel={endTransaction}
            className="min-w-0 flex-1 accent-cyan-400"
          />
          <span className="w-8 shrink-0 text-right font-mono text-[9px] text-zinc-500">
            {poleAngles[limb.id]}°
          </span>
        </div>
      ))}
      <p className="text-[10px] leading-relaxed text-zinc-500">
        拖动手腕或脚踝后，用这里调整肘/膝朝向。
      </p>
    </div>
  )
}

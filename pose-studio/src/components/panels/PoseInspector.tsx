import { boneLabel } from '../../config/boneLabels'
import { useCharacterStore } from '../../store/useCharacterStore'
import { usePoseStore } from '../../store/usePoseStore'
import { ZERO_ROTATION } from '../../types/pose'
import type { RotationAxis } from '../../types/pose'
import { EmptyHint } from '../ui/EmptyHint'
import { NumericInput } from '../ui/NumericInput'

const AXES: Array<{ axis: RotationAxis; label: string }> = [
  { axis: 'x', label: 'X' },
  { axis: 'y', label: 'Y' },
  { axis: 'z', label: 'Z' },
]

const ROOT_AXES: Array<{ index: 0 | 1 | 2; label: string }> = [
  { index: 0, label: 'X' },
  { index: 1, label: 'Y' },
  { index: 2, label: 'Z' },
]

const actionButton =
  'rounded-md border border-white/10 bg-white/[0.04] px-2 py-1.5 text-[11px] text-zinc-300 transition hover:bg-white/[0.08] disabled:cursor-not-allowed disabled:opacity-40'

function RotationRow({
  bone,
  axis,
  label,
  value,
}: {
  bone: string
  axis: RotationAxis
  label: string
  value: number
}) {
  const setBoneRotation = usePoseStore((state) => state.setBoneRotation)
  const beginTransaction = usePoseStore((state) => state.beginTransaction)
  const endTransaction = usePoseStore((state) => state.endTransaction)
  const readableBone = boneLabel(bone)

  return (
    <div className="flex items-center gap-2">
      <span className="w-3 shrink-0 font-mono text-[10px] text-zinc-500">
        {label}
      </span>
      <input
        type="range"
        min={-180}
        max={180}
        step={1}
        value={Math.round(value)}
        aria-label={`${readableBone} ${label} 旋转`}
        onChange={(event) =>
          setBoneRotation(bone, axis, Number(event.target.value))
        }
        onPointerDown={beginTransaction}
        onPointerUp={endTransaction}
        onPointerCancel={endTransaction}
        className="min-w-0 flex-1 accent-cyan-400"
      />
      <div className="w-14 shrink-0">
        <NumericInput
          value={value}
          min={-180}
          max={180}
          step={1}
          label={`${readableBone} ${label} 旋转数值`}
          onBegin={beginTransaction}
          onEnd={endTransaction}
          onCommit={(next) => setBoneRotation(bone, axis, next)}
        />
      </div>
    </div>
  )
}

export function PoseInspector() {
  const character = useCharacterStore((state) => state.character)
  const selectedBone = usePoseStore((state) => state.selectedBone)
  const bones = usePoseStore((state) => state.bones)
  const rootOffset = usePoseStore((state) => state.rootOffset)
  const selectBone = usePoseStore((state) => state.selectBone)
  const setRootOffset = usePoseStore((state) => state.setRootOffset)
  const beginTransaction = usePoseStore((state) => state.beginTransaction)
  const endTransaction = usePoseStore((state) => state.endTransaction)
  const resetPose = usePoseStore((state) => state.resetPose)
  const mirrorPose = usePoseStore((state) => state.mirrorPose)
  const groundPose = usePoseStore((state) => state.groundPose)
  const undo = usePoseStore((state) => state.undo)
  const redo = usePoseStore((state) => state.redo)
  const canUndo = usePoseStore((state) => state.past.length > 0)
  const canRedo = usePoseStore((state) => state.future.length > 0)

  if (!character) {
    return <EmptyHint>角色加载中…</EmptyHint>
  }

  const rotation = selectedBone
    ? (bones[selectedBone] ?? ZERO_ROTATION)
    : ZERO_ROTATION

  return (
    <div className="space-y-2">
      <label className="block text-[11px] text-zinc-500">
        骨骼
        <select
          value={selectedBone ?? ''}
          onChange={(event) => selectBone(event.target.value || null)}
          className="mt-1 w-full rounded-md border border-white/10 bg-black/30 px-2 py-1.5 text-[11px] text-zinc-300 outline-none focus:border-cyan-400/50"
        >
          <option value="">选择骨骼</option>
          {character.skeleton.bones.map((bone) => (
            <option key={bone.name} value={bone.name}>
              {boneLabel(bone.name)}
            </option>
          ))}
        </select>
      </label>

      {selectedBone ? (
        <div className="space-y-1.5 rounded-md border border-white/10 bg-black/20 p-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-medium text-cyan-300">
              {boneLabel(selectedBone)}
            </span>
            <span className="max-w-[130px] truncate font-mono text-[9px] text-zinc-600">
              {selectedBone.replace('mixamorig:', '')}
            </span>
          </div>
          {AXES.map(({ axis, label }) => (
            <RotationRow
              key={axis}
              bone={selectedBone}
              axis={axis}
              label={label}
              value={rotation[axis]}
            />
          ))}
        </div>
      ) : (
        <EmptyHint>未选择关节 — 点击视口中的关节，或从上方选择骨骼</EmptyHint>
      )}

      <div className="rounded-md border border-white/10 bg-black/20 p-2">
        <div className="mb-1 text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
          根位移 (m)
        </div>
        <div className="grid grid-cols-3 gap-1.5">
          {ROOT_AXES.map(({ index, label }) => (
            <label key={label} className="block">
              <span className="mb-0.5 block text-center text-[9px] text-zinc-600">
                {label}
              </span>
              <NumericInput
                value={rootOffset[index]}
                min={-5}
                max={5}
                step={0.01}
                label={`根位移 ${label}`}
                onBegin={beginTransaction}
                onEnd={endTransaction}
                onCommit={(next) => setRootOffset(index, next)}
              />
            </label>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-3 gap-1.5">
        <button type="button" onClick={resetPose} className={actionButton}>
          重置
        </button>
        <button type="button" onClick={mirrorPose} className={actionButton}>
          镜像
        </button>
        <button type="button" onClick={groundPose} className={actionButton}>
          落地
        </button>
      </div>

      <div className="grid grid-cols-2 gap-1.5">
        <button
          type="button"
          onClick={undo}
          disabled={!canUndo}
          className={actionButton}
        >
          撤销
        </button>
        <button
          type="button"
          onClick={redo}
          disabled={!canRedo}
          className={actionButton}
        >
          重做
        </button>
      </div>
    </div>
  )
}

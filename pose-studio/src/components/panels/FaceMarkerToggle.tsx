import { useCharacterStore } from '../../store/useCharacterStore'

export function FaceMarkerToggle() {
  const showFaceMarker = useCharacterStore((state) => state.showFaceMarker)
  const setShowFaceMarker = useCharacterStore((state) => state.setShowFaceMarker)

  return (
    <div className="flex items-center justify-between">
      <div className="flex items-center gap-2 text-[11px] text-zinc-400">
        <span className="h-3 w-5 rounded-sm bg-[#FFD400]" aria-hidden="true" />
        眼部朝向标记
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={showFaceMarker}
        aria-label="显示面部朝向块"
        onClick={() => setShowFaceMarker(!showFaceMarker)}
        className={`relative h-5 w-9 rounded-full border transition ${
          showFaceMarker
            ? 'border-cyan-400/50 bg-cyan-400/30'
            : 'border-white/15 bg-white/10'
        }`}
      >
        <span
          className={`absolute top-0.5 h-3.5 w-3.5 rounded-full bg-white transition-transform ${
            showFaceMarker ? 'translate-x-[18px]' : 'translate-x-0.5'
          }`}
        />
      </button>
    </div>
  )
}

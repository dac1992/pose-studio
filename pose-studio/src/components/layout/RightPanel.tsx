import { EmptyHint } from '../ui/EmptyHint'
import { PanelSection } from '../ui/PanelSection'

const buttonDisabledClass =
  'w-full cursor-not-allowed rounded-md bg-cyan-500/15 px-3 py-2 text-xs font-medium text-cyan-200/40'

export function RightPanel() {
  return (
    <aside className="flex w-[300px] shrink-0 flex-col overflow-y-auto border-l border-white/10 bg-[#0d0d12]">
      <PanelSection title="姿势">
        <EmptyHint>点击视口中的关节开始调整</EmptyHint>
      </PanelSection>

      <PanelSection title="手指">
        <EmptyHint>选择左手或右手调整手指</EmptyHint>
      </PanelSection>

      <PanelSection title="AI 摆姿势">
        <textarea
          disabled
          rows={3}
          placeholder="例如：他坐在地上，双手抱膝，头低着"
          aria-label="姿势描述"
          className="w-full resize-none rounded-md border border-white/10 bg-black/20 px-3 py-2 text-xs text-zinc-500 placeholder:text-zinc-500"
        />
        <button type="button" disabled className={`mt-2 ${buttonDisabledClass}`}>
          AI 摆姿势
        </button>
      </PanelSection>

      <PanelSection title="导出">
        <div className="flex items-center justify-between text-[11px] text-zinc-500">
          <span>格式</span>
          <span className="rounded bg-white/5 px-2 py-0.5 font-mono text-[10px] text-zinc-400">
            GLB
          </span>
        </div>
        <button type="button" disabled className={`mt-2 ${buttonDisabledClass}`}>
          导出 GLB
        </button>
      </PanelSection>
    </aside>
  )
}

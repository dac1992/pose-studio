import { PanelSection } from '../ui/PanelSection'
import { ExportPanel } from '../panels/ExportPanel'
import { FingerPanel } from '../panels/FingerPanel'
import { IKPolePanel } from '../panels/IKPolePanel'
import { PoseInspector } from '../panels/PoseInspector'

export function RightPanel() {
  return (
    <aside className="flex w-[300px] shrink-0 flex-col overflow-y-auto border-l border-white/10 bg-[#0d0d12]">
      <PanelSection title="姿势">
        <PoseInspector />
      </PanelSection>

      <PanelSection title="IK 极向量">
        <IKPolePanel />
      </PanelSection>

      <PanelSection title="手指">
        <FingerPanel />
      </PanelSection>

      <PanelSection title="AI 摆姿势">
        <textarea
          disabled
          rows={3}
          placeholder="例如：他坐在地上，双手抱膝，头低着"
          aria-label="姿势描述"
          className="w-full resize-none rounded-md border border-white/10 bg-black/20 px-3 py-2 text-xs text-zinc-500 placeholder:text-zinc-500"
        />
        <button
          type="button"
          disabled
          className="mt-2 w-full cursor-not-allowed rounded-md bg-cyan-500/15 px-3 py-2 text-xs font-medium text-cyan-200/40"
        >
          AI 摆姿势
        </button>
      </PanelSection>

      <PanelSection title="导出">
        <ExportPanel />
      </PanelSection>
    </aside>
  )
}

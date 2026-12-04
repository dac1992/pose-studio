import { PanelSection } from '../ui/PanelSection'
import { ActionLibrary } from '../panels/ActionLibrary'
import { CharacterPanel } from '../panels/CharacterPanel'
import { ColorPanel } from '../panels/ColorPanel'
import { FaceMarkerToggle } from '../panels/FaceMarkerToggle'
import { SavedPosePanel } from '../panels/SavedPosePanel'

export function LeftPanel() {
  return (
    <aside className="flex w-[260px] shrink-0 flex-col overflow-y-auto border-r border-white/10 bg-[#0d0d12]">
      <PanelSection title="角色" hint="4 个预设">
        <CharacterPanel />
      </PanelSection>

      <PanelSection title="颜色">
        <ColorPanel />
      </PanelSection>

      <PanelSection title="面部朝向块">
        <FaceMarkerToggle />
      </PanelSection>

      <PanelSection title="动作库" hint="16 个动作">
        <ActionLibrary />
      </PanelSection>

      <PanelSection title="自定义姿势" hint="保存 / 加载">
        <SavedPosePanel />
      </PanelSection>
    </aside>
  )
}

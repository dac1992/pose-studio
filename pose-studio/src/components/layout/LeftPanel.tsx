import { EmptyHint } from '../ui/EmptyHint'
import { PanelSection } from '../ui/PanelSection'

const PRESETS = [
  { name: '男', color: '#2F6BFF' },
  { name: '女', color: '#E5484D' },
  { name: '老', color: '#8B5A2B' },
  { name: '少', color: '#30A46C' },
]

export function LeftPanel() {
  return (
    <aside className="flex w-[260px] shrink-0 flex-col overflow-y-auto border-r border-white/10 bg-[#0d0d12]">
      <PanelSection title="角色" hint="4 个预设">
        <div className="grid grid-cols-2 gap-2">
          {PRESETS.map((preset) => (
            <button
              key={preset.name}
              type="button"
              disabled
              className="flex cursor-not-allowed items-center gap-2 rounded-md border border-white/10 bg-white/[0.03] px-3 py-2 text-left opacity-55"
              title="暂未开放"
            >
              <span
                className="h-2.5 w-2.5 rounded-full"
                style={{ backgroundColor: preset.color }}
              />
              <span className="text-xs text-zinc-400">{preset.name}</span>
            </button>
          ))}
        </div>
      </PanelSection>

      <PanelSection title="颜色">
        <div className="flex items-center gap-2">
          <span className="h-7 w-7 rounded-md border border-white/15 bg-[#2F6BFF]" />
          <code className="text-[11px] text-zinc-500">#2F6BFF</code>
        </div>
      </PanelSection>

      <PanelSection title="面部朝向块">
        <div className="flex items-center justify-between text-[11px]">
          <span className="text-zinc-500">显示眼部标记</span>
          <span className="rounded bg-yellow-400/15 px-2 py-0.5 font-mono text-[10px] text-yellow-300">
            #FFD400
          </span>
        </div>
      </PanelSection>

      <PanelSection title="动作库" hint="16 个动作">
        <EmptyHint>动作素材安装后显示在这里</EmptyHint>
      </PanelSection>

      <PanelSection title="自定义姿势">
        <EmptyHint>还没有保存的姿势</EmptyHint>
      </PanelSection>
    </aside>
  )
}

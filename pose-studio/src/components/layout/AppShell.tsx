import { LeftPanel } from './LeftPanel'
import { PlaybackBar } from './PlaybackBar'
import { RightPanel } from './RightPanel'
import { TopBar } from './TopBar'
import { Viewport } from '../../three/Viewport'

export function AppShell() {
  return (
    <div className="flex h-full w-full flex-col overflow-hidden bg-[#0b0b0f] text-zinc-200">
      <TopBar />
      <div className="flex min-h-0 flex-1">
        <LeftPanel />
        <main className="relative min-w-0 flex-1 overflow-hidden">
          <Viewport />
        </main>
        <RightPanel />
      </div>
      <PlaybackBar />
    </div>
  )
}

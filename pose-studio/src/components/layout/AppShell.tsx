import { useState } from 'react'
import { LeftPanel } from './LeftPanel'
import { PlaybackBar } from './PlaybackBar'
import { RightPanel } from './RightPanel'
import { TopBar } from './TopBar'
import { Viewport } from '../../three/Viewport'
import { ApiSettingsModal } from '../modals/ApiSettingsModal'

export function AppShell() {
  const [settingsOpen, setSettingsOpen] = useState(false)

  return (
    <div className="flex h-full w-full flex-col overflow-hidden bg-[#0b0b0f] text-zinc-200">
      <TopBar onOpenSettings={() => setSettingsOpen(true)} />
      <div className="flex min-h-0 flex-1">
        <LeftPanel />
        <main className="relative min-w-0 flex-1 overflow-hidden">
          <Viewport />
        </main>
        <RightPanel />
      </div>
      <PlaybackBar />
      <ApiSettingsModal
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
      />
    </div>
  )
}

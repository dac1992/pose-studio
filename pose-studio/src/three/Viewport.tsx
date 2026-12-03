import { Canvas } from '@react-three/fiber'
import { usePoseStore } from '../store/usePoseStore'
import { ViewControls } from '../components/ui/ViewControls'
import { Scene } from './Scene'

export function Viewport() {
  return (
    <div className="absolute inset-0">
      <Canvas
        shadows="percentage"
        dpr={[1, 2]}
        gl={{ antialias: true }}
        camera={{ position: [2.4, 1.7, 3.4], fov: 42, near: 0.05, far: 100 }}
        onPointerMissed={() => usePoseStore.getState().selectBone(null)}
      >
        <Scene />
      </Canvas>
      <ViewControls />
      <div className="pointer-events-none absolute bottom-3 left-4 rounded-md border border-white/5 bg-black/30 px-2.5 py-1 text-[10px] tracking-wide text-zinc-500 backdrop-blur-sm">
        拖拽旋转 · 点击关节选择 · 滚轮缩放 · 右键平移
      </div>
    </div>
  )
}

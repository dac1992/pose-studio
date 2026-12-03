import { Canvas } from '@react-three/fiber'
import { Scene } from './Scene'

export function Viewport() {
  return (
    <div className="absolute inset-0">
      <Canvas
        shadows="percentage"
        dpr={[1, 2]}
        gl={{ antialias: true }}
        camera={{ position: [2.4, 1.7, 3.4], fov: 42, near: 0.05, far: 100 }}
      >
        <Scene />
      </Canvas>
      <div className="pointer-events-none absolute bottom-3 left-4 rounded-md border border-white/5 bg-black/30 px-2.5 py-1 text-[10px] tracking-wide text-zinc-500 backdrop-blur-sm">
        拖拽旋转 · 滚轮缩放 · 右键平移
      </div>
    </div>
  )
}

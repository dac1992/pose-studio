import { useEffect, useState } from 'react'
import { Canvas } from '@react-three/fiber'
import { usePoseStore } from '../store/usePoseStore'
import { ViewControls } from '../components/ui/ViewControls'
import { ViewportErrorBoundary } from '../components/ui/ViewportErrorBoundary'
import { WebGLFallback } from '../components/ui/WebGLFallback'
import { Scene } from './Scene'

function canCreateWebGLContext(): boolean {
  try {
    const canvas = document.createElement('canvas')
    const context =
      canvas.getContext('webgl2') ??
      canvas.getContext('webgl') ??
      canvas.getContext('experimental-webgl')
    return Boolean(context)
  } catch {
    return false
  }
}

export function Viewport() {
  const [webglReady, setWebglReady] = useState<boolean | null>(null)
  const [retry, setRetry] = useState(0)

  useEffect(() => {
    setWebglReady(canCreateWebGLContext())
  }, [retry])

  function handleRetry() {
    setWebglReady(null)
    setRetry((value) => value + 1)
  }

  if (webglReady === null) {
    return (
      <div className="absolute inset-0 flex items-center justify-center bg-[#0e0e14] text-xs text-zinc-500">
        正在检测 WebGL…
      </div>
    )
  }

  if (!webglReady) {
    return (
      <div className="absolute inset-0 bg-[#0e0e14]">
        <WebGLFallback onRetry={handleRetry} />
      </div>
    )
  }

  return (
    <div className="absolute inset-0">
      <ViewportErrorBoundary
        key={retry}
        fallback={
          <div className="absolute inset-0 bg-[#0e0e14]">
            <WebGLFallback onRetry={handleRetry} />
          </div>
        }
      >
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
      </ViewportErrorBoundary>
    </div>
  )
}

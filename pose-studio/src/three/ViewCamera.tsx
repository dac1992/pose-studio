import { useLayoutEffect } from 'react'
import { useThree } from '@react-three/fiber'
import type { ViewMode } from '../store/useViewStore'
import { useViewStore } from '../store/useViewStore'

export const VIEW_TARGET: [number, number, number] = [0, 0.95, 0]

const CAMERA_POSITIONS: Record<ViewMode, [number, number, number]> = {
  perspective: [2.4, 1.7, 3.4],
  front: [0, 1.2, 4],
  side: [4, 1.2, 0],
  top: [0, 5, 0.001],
}

export function ViewCamera() {
  const { camera } = useThree()
  const view = useViewStore((state) => state.view)
  const nonce = useViewStore((state) => state.nonce)

  useLayoutEffect(() => {
    const [x, y, z] = CAMERA_POSITIONS[view]
    camera.position.set(x, y, z)
    camera.lookAt(VIEW_TARGET[0], VIEW_TARGET[1], VIEW_TARGET[2])
    camera.updateProjectionMatrix()
  }, [camera, view, nonce])

  return null
}

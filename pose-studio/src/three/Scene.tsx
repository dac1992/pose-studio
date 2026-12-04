import { OrbitControls } from '@react-three/drei'
import * as THREE from 'three'
import { usePoseStore } from '../store/usePoseStore'
import { useViewStore } from '../store/useViewStore'
import { AnimationController } from './anim/AnimationController'
import { Character } from './character/Character'
import { IKHandles } from './pose/IKHandles'
import { PoseController } from './pose/PoseController'
import { SelectionMarker } from './pose/SelectionMarker'
import { VIEW_TARGET, ViewCamera } from './ViewCamera'

export function Scene() {
  const view = useViewStore((state) => state.view)
  const nonce = useViewStore((state) => state.nonce)
  const gridVisible = useViewStore((state) => state.gridVisible)
  const isIkDragging = usePoseStore((state) => state.isIkDragging)

  return (
    <>
      <color attach="background" args={['#0e0e14']} />
      <fog attach="fog" args={['#0e0e14', 7, 16]} />

      <ambientLight intensity={0.55} />
      <hemisphereLight args={['#c7d2fe', '#171720', 0.55]} />
      <directionalLight
        position={[3.5, 5.5, 3]}
        intensity={2.4}
        color="#ffffff"
        castShadow
        shadow-mapSize-width={2048}
        shadow-mapSize-height={2048}
        shadow-camera-left={-3}
        shadow-camera-right={3}
        shadow-camera-top={3}
        shadow-camera-bottom={-3}
        shadow-camera-near={0.1}
        shadow-camera-far={20}
        shadow-bias={-0.0004}
        shadow-normalBias={0.02}
      />
      <directionalLight position={[-4, 3, -2]} intensity={0.65} color="#93c5fd" />
      <directionalLight position={[0, 2.4, 4]} intensity={0.55} color="#e2e8f0" />

      <ViewCamera />

      <group>
        <mesh rotation-x={-Math.PI / 2} position-y={-0.002} receiveShadow>
          <circleGeometry args={[2.2, 64]} />
          <meshStandardMaterial color="#13131a" roughness={0.95} metalness={0} />
        </mesh>
        {gridVisible ? (
          <gridHelper args={[12, 24, '#2a2a38', '#181820']} position-y={0.001} />
        ) : null}
      </group>

      <Character />
      <PoseController />
      <AnimationController />
      <SelectionMarker />
      <IKHandles />

      <OrbitControls
        key={`orbit-${view}-${nonce}`}
        makeDefault
        enabled={!isIkDragging}
        target={VIEW_TARGET}
        enableDamping
        dampingFactor={0.08}
        minDistance={1.2}
        maxDistance={8}
        maxPolarAngle={Math.PI / 2 - 0.02}
        mouseButtons={{
          LEFT: THREE.MOUSE.ROTATE,
          MIDDLE: THREE.MOUSE.PAN,
          RIGHT: THREE.MOUSE.PAN,
        }}
      />
    </>
  )
}

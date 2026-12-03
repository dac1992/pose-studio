import { OrbitControls } from '@react-three/drei'
import * as THREE from 'three'

export function Scene() {
  return (
    <>
      <color attach="background" args={['#0e0e14']} />
      <fog attach="fog" args={['#0e0e14', 7, 16]} />

      <ambientLight intensity={0.55} />
      <hemisphereLight args={['#c7d2fe', '#171720', 0.55]} />
      <directionalLight position={[4, 6, 3]} intensity={2.2} color="#ffffff" />
      <directionalLight position={[-4, 3, -2]} intensity={0.7} color="#93c5fd" />

      <group>
        <mesh rotation-x={-Math.PI / 2} position-y={-0.002}>
          <circleGeometry args={[2.2, 64]} />
          <meshStandardMaterial color="#13131a" roughness={0.95} metalness={0} />
        </mesh>
        <gridHelper
          args={[12, 24, '#2a2a38', '#181820']}
          position-y={0.001}
        />
      </group>

      <OrbitControls
        makeDefault
        target={[0, 0.95, 0]}
        enableDamping
        dampingFactor={0.08}
        minDistance={1.2}
        maxDistance={8}
        maxPolarAngle={Math.PI / 2 - 0.02}
        mouseButtons={{ MIDDLE: THREE.MOUSE.PAN }}
      />
    </>
  )
}

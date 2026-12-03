import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import type { Mesh } from 'three'
import { useCharacterStore } from '../../store/useCharacterStore'
import { usePoseStore } from '../../store/usePoseStore'
import { CHARACTER_PRESETS } from '../character/presets'

const noRaycast = () => {}

export function SelectionMarker() {
  const markerRef = useRef<Mesh>(null)
  const character = useCharacterStore((state) => state.character)
  const selectedBone = usePoseStore((state) => state.selectedBone)

  const bone = useMemo(() => {
    if (!character || !selectedBone) {
      return null
    }
    return (
      character.skeleton.bones.find((item) => item.name === selectedBone) ??
      null
    )
  }, [character, selectedBone])

  useFrame(() => {
    if (!markerRef.current || !bone) {
      return
    }
    bone.getWorldPosition(markerRef.current.position)
  })

  if (!bone) {
    return null
  }

  const markerRadius = character
    ? CHARACTER_PRESETS[character.presetId].height * 0.016
    : 0.028

  return (
    <mesh ref={markerRef} raycast={noRaycast} renderOrder={999}>
      <sphereGeometry args={[markerRadius, 16, 12]} />
      <meshBasicMaterial
        color="#22d3ee"
        depthTest={false}
        transparent
        opacity={0.95}
      />
    </mesh>
  )
}

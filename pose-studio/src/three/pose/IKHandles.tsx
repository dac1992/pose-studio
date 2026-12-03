import { useEffect, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import type { ThreeEvent } from '@react-three/fiber'
import { Plane, Raycaster, Vector2, Vector3 } from 'three'
import type { Group } from 'three'
import { LIMB_LIST, type LimbDefinition } from '../../config/limbs'
import { useCharacterStore } from '../../store/useCharacterStore'
import { usePoseStore } from '../../store/usePoseStore'
import type { LimbId } from '../../types/pose'
import { CHARACTER_PRESETS } from '../character/presets'
import { solveTwoBoneIK } from './TwoBoneIK'

const noRaycast = () => {}

export function IKHandles() {
  const { camera, gl } = useThree()
  const character = useCharacterStore((state) => state.character)
  const groupRefs = useRef<Record<string, Group | null>>({})
  const activeLimb = useRef<LimbId | null>(null)
  const activeTarget = useRef<Vector3 | null>(null)
  const cleanupRef = useRef<(() => void) | null>(null)

  useEffect(() => {
    return () => {
      cleanupRef.current?.()
      document.body.style.cursor = 'default'
    }
  }, [])

  useFrame(() => {
    if (!character) {
      return
    }

    for (const limb of LIMB_LIST) {
      const group = groupRefs.current[limb.id]
      if (!group) {
        continue
      }

      if (activeLimb.current === limb.id && activeTarget.current) {
        group.position.copy(activeTarget.current)
        continue
      }

      const bone = character.skeleton.bones.find(
        (item) => item.name === limb.tip,
      )
      if (bone) {
        bone.getWorldPosition(group.position)
      }
    }
  })

  if (!character) {
    return null
  }

  const activeCharacter = character
  const height = CHARACTER_PRESETS[character.presetId].height
  const hitRadius = height * 0.075
  const visualRadius = height * 0.028

  function startDrag(
    limb: LimbDefinition,
    event: ThreeEvent<PointerEvent>,
  ): void {
    if (event.button !== 0 || activeLimb.current) {
      return
    }
    event.stopPropagation()
    document.body.style.cursor = 'grabbing'

    const targetBone = activeCharacter.skeleton.bones.find(
      (bone) => bone.name === limb.tip,
    )
    if (!targetBone) {
      return
    }

    const poseStore = usePoseStore.getState()
    poseStore.beginTransaction()
    poseStore.setIkDragging(true)
    activeLimb.current = limb.id

    const startPoint = targetBone.getWorldPosition(new Vector3())
    activeTarget.current = startPoint.clone()

    const normal = new Vector3()
    camera.getWorldDirection(normal)
    const plane = new Plane().setFromNormalAndCoplanarPoint(normal, startPoint)
    const raycaster = new Raycaster()
    const rect = gl.domElement.getBoundingClientRect()

    const onMove = (nativeEvent: PointerEvent) => {
      const ndc = new Vector2(
        ((nativeEvent.clientX - rect.left) / rect.width) * 2 - 1,
        -((nativeEvent.clientY - rect.top) / rect.height) * 2 + 1,
      )
      raycaster.setFromCamera(ndc, camera)

      const hit = new Vector3()
      if (!raycaster.ray.intersectPlane(plane, hit)) {
        return
      }

      const state = usePoseStore.getState()
      const solution = solveTwoBoneIK(
        activeCharacter,
        limb.id,
        hit,
        state.poleAngles[limb.id],
      )
      if (!solution) {
        return
      }

      activeTarget.current = solution.target.clone()
      state.setBoneRotations(solution.rotations)
    }

    const finish = () => {
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerup', finish)
      window.removeEventListener('pointercancel', finish)
      const state = usePoseStore.getState()
      state.endTransaction()
      state.setIkDragging(false)
      activeLimb.current = null
      activeTarget.current = null
      cleanupRef.current = null
      document.body.style.cursor = 'default'
    }

    cleanupRef.current = finish
    window.addEventListener('pointermove', onMove)
    window.addEventListener('pointerup', finish)
    window.addEventListener('pointercancel', finish)
  }

  return (
    <>
      {LIMB_LIST.map((limb) => (
        <group
          key={limb.id}
          ref={(node) => {
            groupRefs.current[limb.id] = node
          }}
        >
          <mesh
            onPointerDown={(event) => startDrag(limb, event)}
            onPointerOver={() => {
              document.body.style.cursor = 'grab'
            }}
            onPointerOut={() => {
              if (!activeLimb.current) {
                document.body.style.cursor = 'default'
              }
            }}
          >
            <sphereGeometry args={[hitRadius, 12, 10]} />
            <meshBasicMaterial transparent opacity={0} depthWrite={false} />
          </mesh>
          <mesh raycast={noRaycast} renderOrder={998}>
            <sphereGeometry args={[visualRadius, 16, 12]} />
            <meshBasicMaterial
              color={limb.color}
              depthTest={false}
              transparent
              opacity={0.88}
            />
          </mesh>
        </group>
      ))}
    </>
  )
}

import { useEffect, useMemo, useRef } from 'react'
import type { ThreeEvent } from '@react-three/fiber'
import { useCharacterStore } from '../../store/useCharacterStore'
import { usePoseStore } from '../../store/usePoseStore'
import { readBoneFromPointerEvent } from '../pose/jointSelection'
import { createCharacter } from './createCharacter'

export function Character() {
  const presetId = useCharacterStore((state) => state.presetId)
  const color = useCharacterStore((state) => state.color)
  const showFaceMarker = useCharacterStore((state) => state.showFaceMarker)
  const setCharacter = useCharacterStore((state) => state.setCharacter)
  const initializePose = usePoseStore((state) => state.initialize)
  const selectBone = usePoseStore((state) => state.selectBone)

  const character = useMemo(() => createCharacter(presetId), [presetId])
  const hydratedRef = useRef(false)

  function handleClick(event: ThreeEvent<MouseEvent>) {
    if (event.delta > 3) {
      return
    }
    event.stopPropagation()
    const bone = readBoneFromPointerEvent(event)
    if (bone) {
      selectBone(bone)
    }
  }

  useEffect(() => {
    character.setColor(color)
  }, [character, color])

  useEffect(() => {
    character.setFaceMarkerVisible(showFaceMarker)
  }, [character, showFaceMarker])

  useEffect(() => {
    setCharacter(character)
    initializePose(character, {
      preservePose: !hydratedRef.current,
    })
    hydratedRef.current = true
    return () => {
      setCharacter(null)
    }
  }, [character, setCharacter, initializePose])

  useEffect(() => {
    return () => {
      character.dispose()
    }
  }, [character])

  return <primitive object={character.root} onClick={handleClick} />
}

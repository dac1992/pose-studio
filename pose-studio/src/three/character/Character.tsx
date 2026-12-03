import { useEffect, useMemo } from 'react'
import { useCharacterStore } from '../../store/useCharacterStore'
import { createCharacter } from './createCharacter'

export function Character() {
  const presetId = useCharacterStore((state) => state.presetId)
  const color = useCharacterStore((state) => state.color)
  const showFaceMarker = useCharacterStore((state) => state.showFaceMarker)
  const setRoot = useCharacterStore((state) => state.setRoot)

  const character = useMemo(() => createCharacter(presetId), [presetId])

  useEffect(() => {
    character.setColor(color)
  }, [character, color])

  useEffect(() => {
    character.setFaceMarkerVisible(showFaceMarker)
  }, [character, showFaceMarker])

  useEffect(() => {
    setRoot(character.root)
    return () => {
      setRoot(null)
    }
  }, [character, setRoot])

  useEffect(() => {
    return () => {
      character.dispose()
    }
  }, [character])

  return <primitive object={character.root} />
}

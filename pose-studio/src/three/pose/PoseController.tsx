import { useLayoutEffect } from 'react'
import { useCharacterStore } from '../../store/useCharacterStore'
import { usePoseStore } from '../../store/usePoseStore'
import { applyPoseToCharacter } from './applyPose'

export function PoseController() {
  const character = useCharacterStore((state) => state.character)
  const bones = usePoseStore((state) => state.bones)
  const rootOffset = usePoseStore((state) => state.rootOffset)

  useLayoutEffect(() => {
    if (character && Object.keys(bones).length > 0) {
      applyPoseToCharacter(character, bones, rootOffset)
    }
  }, [character, bones, rootOffset])

  return null
}

import { Vector3 } from 'three'
import { LIMBS } from '../src/config/limbs'
import { createCharacter } from '../src/three/character/createCharacter'
import { applyPoseToCharacter } from '../src/three/pose/applyPose'
import { solveTwoBoneIK } from '../src/three/pose/TwoBoneIK'
import type { LimbId } from '../src/types/pose'

const character = createCharacter('male')
const basePose = character.defaultPose
applyPoseToCharacter(character, basePose, [0, 0, 0])

const cases: Array<{ limb: LimbId; offset: [number, number, number] }> = [
  { limb: 'leftArm', offset: [0.25, 0.35, 0.15] },
  { limb: 'rightArm', offset: [-0.25, 0.35, 0.15] },
  { limb: 'leftLeg', offset: [0.05, 0.15, 0.25] },
  { limb: 'rightLeg', offset: [-0.05, 0.15, 0.25] },
]

let failed = false

for (const test of cases) {
  const tip = character.skeleton.bones.find(
    (bone) => bone.name === LIMBS[test.limb].tip,
  )
  if (!tip) {
    console.log(`[ik] ${test.limb}: missing tip bone`)
    failed = true
    continue
  }

  const start = tip.getWorldPosition(new Vector3())
  const target = start.clone().add(new Vector3(...test.offset))
  const solution = solveTwoBoneIK(character, test.limb, target, 0)

  if (!solution) {
    console.log(`[ik] ${test.limb}: no solution`)
    failed = true
    continue
  }

  applyPoseToCharacter(
    character,
    { ...basePose, ...solution.rotations },
    [0, 0, 0],
  )

  const actual = tip.getWorldPosition(new Vector3())
  const error = actual.distanceTo(solution.target)
  console.log(
    `[ik] ${test.limb}: target=(${solution.target.x.toFixed(3)}, ${solution.target.y.toFixed(3)}, ${solution.target.z.toFixed(3)}) actual=(${actual.x.toFixed(3)}, ${actual.y.toFixed(3)}, ${actual.z.toFixed(3)}) error=${error.toFixed(4)}`,
  )

  if (error > 0.02) {
    failed = true
  }
}

character.dispose()
process.exit(failed ? 1 : 0)

import { CHARACTER_PRESETS } from '../src/three/character/presets'
import {
  createSavedPose,
  sanitizePose,
  sanitizeSavedPose,
  sanitizeSavedPoseList,
  sanitizeStoredCharacter,
  scalePoseToPreset,
} from '../src/lib/serialization'
import type { RootOffset } from '../src/types/pose'

const pose = {
  bones: {
    'mixamorig:Hips': { x: 10, y: 0, z: 0 },
    'mixamorig:LeftHandIndex1': { x: 0, y: 0, z: -50 },
  },
  rootOffset: [0.5, 1, 0] as RootOffset,
}

const female = scalePoseToPreset(pose, 'male', 'female')
const femaleRatio = CHARACTER_PRESETS.female.height / CHARACTER_PRESETS.male.height
const child = scalePoseToPreset(pose, 'male', 'child')
const childRatio = CHARACTER_PRESETS.child.height / CHARACTER_PRESETS.male.height

if (Math.abs(female.rootOffset[0] - 0.5 * femaleRatio) > 1e-9) {
  throw new Error(`female root X scaled wrong: ${female.rootOffset[0]}`)
}
if (Math.abs(child.rootOffset[1] - 1 * childRatio) > 1e-9) {
  throw new Error(`child root Y scaled wrong: ${child.rootOffset[1]}`)
}
if (child.bones['mixamorig:Hips'].x !== 10) {
  throw new Error('rotation must not be scaled across presets')
}

const sanitized = sanitizePose({
  bones: {
    bad: { x: 0, y: 0, z: 0 },
    'mixamorig:Hips': { x: 999, y: 0, z: 0 },
  },
  rootOffset: [0, 0, 0],
})
if (!sanitized) {
  throw new Error('valid pose rejected')
}
if (sanitized.bones['mixamorig:Hips'].x !== 180) {
  throw new Error('rotation clamp failed')
}
if ('bad' in sanitized.bones) {
  throw new Error('invalid bone name kept')
}
if (sanitizePose({ bones: {}, rootOffset: [0, 0, 0] }) !== null) {
  throw new Error('empty bone map should be rejected')
}
if (
  sanitizePose({
    bones: { 'mixamorig:Hips': { x: 0, y: 0, z: 0 } },
    rootOffset: [1, 2],
  }) !== null
) {
  throw new Error('invalid root offset should be rejected')
}

const saved = createSavedPose('  跨体型  ', pose, 'male', 1000)
if (saved.name !== '跨体型' || saved.id.length === 0) {
  throw new Error('saved pose metadata wrong')
}
if (!sanitizeSavedPose(saved)) {
  throw new Error('valid saved pose rejected')
}
if (sanitizeSavedPose({ id: '', name: 'x' })) {
  throw new Error('invalid saved pose accepted')
}
const list = sanitizeSavedPoseList([saved, { bad: true }, saved])
if (!list || list.length !== 1) {
  throw new Error('saved pose list dedupe failed')
}

const stored = sanitizeStoredCharacter({
  presetId: 'female',
  colors: {
    male: '#2F6BFF',
    female: '#E5484D',
    old: '#8B5A2B',
    child: '#30A46C',
  },
  showFaceMarker: false,
})
if (!stored || stored.presetId !== 'female' || stored.showFaceMarker) {
  throw new Error('stored character rejected or parsed wrong')
}
if (
  sanitizeStoredCharacter({
    presetId: 'alien',
    colors: {},
    showFaceMarker: true,
  })
) {
  throw new Error('invalid stored character accepted')
}

console.log(
  `OK: cross-preset root X=${female.rootOffset[0].toFixed(4)} child Y=${child.rootOffset[1].toFixed(4)}, sanitize/list/stored valid`,
)

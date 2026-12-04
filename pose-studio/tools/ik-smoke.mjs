import { mkdir } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { chromium } from 'playwright-core'

const here = dirname(fileURLToPath(import.meta.url))
const outputDir = join(here, 'output')
await mkdir(outputDir, { recursive: true })

const browser = await chromium.launch({
  channel: 'chrome',
  headless: true,
  args: ['--enable-unsafe-swiftshader', '--use-angle=swiftshader'],
})
const context = await browser.newContext({
  viewport: { width: 1440, height: 900 },
  acceptDownloads: true,
})
const page = await context.newPage()

const errors = []
const failures = []
page.on('pageerror', (error) => errors.push(`pageerror: ${error.message}`))
page.on('console', (message) => {
  if (message.type() === 'error') {
    errors.push(`console: ${message.text()}`)
  }
})

function check(condition, message) {
  if (!condition) {
    failures.push(message)
  }
}

function near(value, expected, tolerance = 1) {
  return Math.abs(Number(value) - expected) <= tolerance
}

await page.goto('http://localhost:5173/', { waitUntil: 'networkidle' })
await page.waitForTimeout(2500)

const boneSelect = page.getByRole('combobox', { name: '骨骼' })
const rightPanel = page.locator('aside').nth(1)

async function selectBone(name) {
  await boneSelect.selectOption(name)
  await page.waitForTimeout(200)
}

async function readAxis(name, label, axis) {
  await selectBone(name)
  const input = page.getByRole('spinbutton', {
    name: `${label} ${axis} 旋转数值`,
  })
  return Number(await input.inputValue())
}

async function setRange(locator, value) {
  await locator.evaluate((element, nextValue) => {
    const input = element
    const setter = Object.getOwnPropertyDescriptor(
      HTMLInputElement.prototype,
      'value',
    )?.set
    setter?.call(input, String(nextValue))
    input.dispatchEvent(new Event('input', { bubbles: true }))
    input.dispatchEvent(new Event('change', { bubbles: true }))
  }, value)
  await page.waitForTimeout(300)
}

await page.screenshot({ path: join(outputDir, 'ik-initial.png') })

const wrist = { x: 789, y: 461 }

const armBeforeRight = await readAxis('mixamorig:LeftArm', '左上臂', 'X')
await page.mouse.click(wrist.x, wrist.y, { button: 'right' })
await page.waitForTimeout(350)
const armAfterRight = await readAxis('mixamorig:LeftArm', '左上臂', 'X')
console.log(`[ik] right click arm X ${armBeforeRight} -> ${armAfterRight}`)
check(
  near(armBeforeRight, armAfterRight, 0.1),
  'right click started IK drag',
)

await selectBone('mixamorig:Hips')
await page.mouse.move(wrist.x, wrist.y)
await page.mouse.down()
await page.mouse.move(860, 340, { steps: 15 })
await page.mouse.up()
await page.waitForTimeout(700)
await page.screenshot({ path: join(outputDir, 'ik-drag.png') })

const selectedAfterDrag = await boneSelect.inputValue()
console.log(`[ik] selected after drag=${selectedAfterDrag}`)
check(
  selectedAfterDrag === 'mixamorig:Hips',
  'IK drag changed bone selection',
)

const armX = await readAxis('mixamorig:LeftArm', '左上臂', 'X')
const armY = await readAxis('mixamorig:LeftArm', '左上臂', 'Y')
const armZ = await readAxis('mixamorig:LeftArm', '左上臂', 'Z')
const foreX = await readAxis('mixamorig:LeftForeArm', '左前臂', 'X')
const foreZ = await readAxis('mixamorig:LeftForeArm', '左前臂', 'Z')
console.log(
  `[ik] after drag arm=(${armX},${armY},${armZ}) forearm=(${foreX},${foreZ})`,
)
check(
  Math.abs(armX) + Math.abs(armY) + Math.abs(armZ) > 1,
  'IK drag did not rotate upper arm',
)
check(
  Math.abs(foreX) + Math.abs(foreZ) > 1,
  'IK drag did not rotate forearm',
)

const poleSlider = page.getByRole('slider', { name: '左肘 极向量' })
await setRange(poleSlider, 90)
const poleArmX = await readAxis('mixamorig:LeftArm', '左上臂', 'X')
const poleArmZ = await readAxis('mixamorig:LeftArm', '左上臂', 'Z')
const poleForeX = await readAxis('mixamorig:LeftForeArm', '左前臂', 'X')
console.log(
  `[ik] after pole 90 armX=${poleArmX} armZ=${poleArmZ} foreX=${poleForeX}`,
)
check(
  Math.abs(poleArmX - armX) > 0.5 ||
    Math.abs(poleArmZ - armZ) > 0.5 ||
    Math.abs(poleForeX - foreX) > 0.5,
  'pole angle did not change IK pose',
)

await page.getByRole('button', { name: '握拳', exact: true }).click()
await page.waitForTimeout(400)
await page.screenshot({ path: join(outputDir, 'fingers-fist.png') })
const fistIndexZ = await readAxis(
  'mixamorig:LeftHandIndex1',
  '左手食指1',
  'Z',
)
console.log(`[finger] left fist index Z=${fistIndexZ}`)
check(near(fistIndexZ, -50, 2), `left fist index Z expected -50, got ${fistIndexZ}`)

await page.getByRole('button', { name: '张开', exact: true }).click()
await page.waitForTimeout(350)
const openIndexZ = await readAxis(
  'mixamorig:LeftHandIndex1',
  '左手食指1',
  'Z',
)
console.log(`[finger] left open index Z=${openIndexZ}`)
check(near(openIndexZ, 0, 1), `left open index Z expected 0, got ${openIndexZ}`)

await page.getByRole('button', { name: '右手', exact: true }).click()
await page.waitForTimeout(150)
await page.getByRole('button', { name: '握拳', exact: true }).click()
await page.waitForTimeout(350)
const rightFistZ = await readAxis(
  'mixamorig:RightHandIndex1',
  '右手食指1',
  'Z',
)
console.log(`[finger] right fist index Z=${rightFistZ}`)
check(near(rightFistZ, 50, 2), `right fist index Z expected 50, got ${rightFistZ}`)

await page.getByRole('button', { name: '左手', exact: true }).click()
await page.waitForTimeout(150)
const indexSlider = page.getByRole('slider', { name: '左手食指弯曲' })
await setRange(indexSlider, 50)
const halfIndexZ = await readAxis(
  'mixamorig:LeftHandIndex1',
  '左手食指1',
  'Z',
)
console.log(`[finger] left index 50 -> Z=${halfIndexZ}`)
check(near(halfIndexZ, -25, 2), `left index 50 expected -25, got ${halfIndexZ}`)

const thumbSlider = page.getByRole('slider', { name: '左手拇指张开' })
await setRange(thumbSlider, 100)
const thumbY = await readAxis('mixamorig:LeftHandThumb1', '左手拇指1', 'Y')
console.log(`[finger] left thumb spread 100 -> Y=${thumbY}`)
check(near(thumbY, 30, 2), `thumb spread Y expected 30, got ${thumbY}`)

await page.getByRole('button', { name: '全不选' }).click()
const downloadPromise = page.waitForEvent('download', { timeout: 15000 })
await page.getByRole('button', { name: '导出 GLB' }).click()
const download = await downloadPromise
const exportPath = join(outputDir, 'browser-ik-finger-export.glb')
await download.saveAs(exportPath)
console.log(`[ik] exported ${download.suggestedFilename()} -> ${exportPath}`)

await page.getByRole('button', { name: '撤销', exact: true }).click()
await page.waitForTimeout(350)
const thumbAfterUndo = await page
  .getByRole('slider', { name: '左手拇指张开' })
  .inputValue()
console.log(`[finger] thumb after undo=${thumbAfterUndo}`)
check(near(thumbAfterUndo, 0, 1), `thumb after undo expected 0, got ${thumbAfterUndo}`)

await page.getByRole('button', { name: '撤销', exact: true }).click()
await page.waitForTimeout(350)
const indexAfterUndo = await page
  .getByRole('slider', { name: '左手食指弯曲' })
  .inputValue()
console.log(`[finger] index after undo=${indexAfterUndo}`)
check(near(indexAfterUndo, 0, 1), `index after undo expected 0, got ${indexAfterUndo}`)

await page.getByRole('button', { name: '前', exact: true }).click()
await page.waitForTimeout(700)
const canvasBox = await page.locator('canvas').boundingBox()
if (canvasBox) {
  await page.mouse.move(
    canvasBox.x + canvasBox.width / 2,
    canvasBox.y + canvasBox.height / 2,
  )
  await page.mouse.wheel(0, -300)
  await page.waitForTimeout(500)
}
await page.getByRole('button', { name: '左手', exact: true }).click()

const gestures = [
  { label: '张开', file: 'open' },
  { label: '握拳', file: 'fist' },
  { label: '半握', file: 'half' },
  { label: '点赞', file: 'thumbs-up' },
  { label: '指人', file: 'point' },
  { label: 'V 字', file: 'v' },
]

for (const gesture of gestures) {
  await rightPanel
    .getByRole('button', { name: gesture.label, exact: true })
    .click()
  await page.waitForTimeout(350)
  await page.screenshot({
    path: join(outputDir, `gesture-${gesture.file}.png`),
  })
  console.log(`[finger] gesture screenshot ${gesture.label}`)
}

console.log(
  `[ik] browser errors: ${errors.length === 0 ? 'none' : errors.join(' | ')}`,
)
for (const failure of failures) {
  console.log(`[ik] FAILED: ${failure}`)
}

await browser.close()
process.exit(errors.length > 0 || failures.length > 0 ? 1 : 0)

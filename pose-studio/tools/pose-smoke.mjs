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

function near(value, expected, tolerance = 0.02) {
  return Math.abs(Number(value) - expected) <= tolerance
}

await page.goto('http://localhost:5173/', { waitUntil: 'networkidle' })
await page.waitForTimeout(2500)

const rightPanel = page.locator('aside').nth(1)
const boneSelect = page.getByRole('combobox', { name: '骨骼' })

const defaultBone = await boneSelect.inputValue()
console.log(`[pose] default bone=${defaultBone}`)
check(defaultBone === 'mixamorig:Hips', `expected default Hips, got ${defaultBone}`)

await boneSelect.selectOption('mixamorig:Spine')
await page.waitForTimeout(200)

const spineX = page.getByRole('spinbutton', { name: '腰部 X 旋转数值' })
await spineX.fill('30')
await page.waitForTimeout(200)
await spineX.press('Enter')
await page.waitForTimeout(300)
const spineSet = await spineX.inputValue()
console.log(`[pose] spine X after set=${spineSet}`)
check(near(spineSet, 30, 0.001), `spine X set expected 30, got ${spineSet}`)

await rightPanel.getByRole('button', { name: '撤销', exact: true }).click()
await page.waitForTimeout(300)
const spineUndo = await spineX.inputValue()
console.log(`[pose] spine X after undo=${spineUndo}`)
check(near(spineUndo, 0, 0.001), `spine X undo expected 0, got ${spineUndo}`)

await rightPanel.getByRole('button', { name: '重做', exact: true }).click()
await page.waitForTimeout(300)
const spineRedo = await spineX.inputValue()
console.log(`[pose] spine X after redo=${spineRedo}`)
check(near(spineRedo, 30, 0.001), `spine X redo expected 30, got ${spineRedo}`)

await rightPanel.getByRole('button', { name: '重置', exact: true }).click()
await page.waitForTimeout(300)
const spineReset = await spineX.inputValue()
console.log(`[pose] spine X after reset=${spineReset}`)
check(near(spineReset, 0, 0.001), `spine X reset expected 0, got ${spineReset}`)

await boneSelect.selectOption('mixamorig:LeftArm')
await page.waitForTimeout(200)
const leftArmY = page.getByRole('spinbutton', { name: '左上臂 Y 旋转数值' })
await leftArmY.fill('20')
await leftArmY.press('Enter')
await page.waitForTimeout(300)

await rightPanel.getByRole('button', { name: '镜像', exact: true }).click()
await page.waitForTimeout(400)
const mirroredBone = await boneSelect.inputValue()
const rightArmY = page.getByRole('spinbutton', { name: '右上臂 Y 旋转数值' })
const rightArmYValue = await rightArmY.inputValue()
console.log(
  `[pose] mirror bone=${mirroredBone} rightArmY=${rightArmYValue}`,
)
check(
  mirroredBone === 'mixamorig:RightArm',
  `mirror selection expected RightArm, got ${mirroredBone}`,
)
check(near(rightArmYValue, -20, 0.001), `mirrored right arm Y expected -20, got ${rightArmYValue}`)

const rootY = page.getByRole('spinbutton', { name: '根位移 Y' })
await rootY.fill('0.5')
await rootY.press('Enter')
await page.waitForTimeout(300)
const rootBefore = await rootY.inputValue()
await rightPanel.getByRole('button', { name: '落地', exact: true }).click()
await page.waitForTimeout(500)
const rootAfter = await rootY.inputValue()
console.log(`[pose] root Y ${rootBefore} -> ${rootAfter}`)
check(near(rootAfter, 0, 0.02), `ground expected root Y near 0, got ${rootAfter}`)

const rootX = page.getByRole('spinbutton', { name: '根位移 X' })
await rootX.fill('')
await rootX.pressSequentially('0.25')
await page.waitForTimeout(200)
const typedRootX = await rootX.inputValue()
console.log(`[pose] typed root X=${typedRootX}`)
check(near(typedRootX, 0.25, 0.001), `typed root X expected 0.25, got ${typedRootX}`)
await rootX.press('Enter')
await rootX.fill('0')
await rootX.press('Enter')

await page.getByRole('button', { name: '前', exact: true }).click()
await page.waitForTimeout(800)
await page.screenshot({ path: join(outputDir, 'pose-front.png') })
await page.getByRole('button', { name: '侧', exact: true }).click()
await page.waitForTimeout(800)
await page.screenshot({ path: join(outputDir, 'pose-side.png') })
await page.getByRole('button', { name: '顶', exact: true }).click()
await page.waitForTimeout(800)
await page.screenshot({ path: join(outputDir, 'pose-top.png') })
await page.getByRole('button', { name: '透视', exact: true }).click()
await page.waitForTimeout(800)

const gridButton = page.getByRole('button', { name: '网格', exact: true })
const gridBefore = await gridButton.getAttribute('aria-pressed')
await gridButton.click()
await page.waitForTimeout(300)
const gridAfter = await gridButton.getAttribute('aria-pressed')
await gridButton.click()
console.log(`[pose] grid ${gridBefore} -> ${gridAfter}`)
check(gridBefore === 'true' && gridAfter === 'false', 'grid toggle failed')

await boneSelect.selectOption('mixamorig:Hips')
await page.waitForTimeout(200)
const canvasBox = await page.locator('canvas').boundingBox()
if (canvasBox) {
  await page.mouse.click(
    canvasBox.x + canvasBox.width / 2,
    canvasBox.y + canvasBox.height * 0.3,
  )
  await page.waitForTimeout(500)
}
const boneAfterClick = await boneSelect.inputValue()
console.log(`[pose] bone after canvas click=${boneAfterClick}`)
check(
  boneAfterClick !== 'mixamorig:Hips',
  'canvas click did not select a bone',
)

if (canvasBox) {
  await page.mouse.click(
    canvasBox.x + canvasBox.width * 0.85,
    canvasBox.y + canvasBox.height * 0.18,
  )
  await page.waitForTimeout(400)
}
const boneAfterEmpty = await boneSelect.inputValue()
console.log(`[pose] bone after empty click=${boneAfterEmpty || '(none)'}`)
check(boneAfterEmpty === '', 'empty click did not clear selection')

await boneSelect.selectOption('mixamorig:Spine')
await page.waitForTimeout(200)
const finalSpineX = page.getByRole('spinbutton', { name: '腰部 X 旋转数值' })
await finalSpineX.fill('30')
await finalSpineX.press('Enter')
await page.waitForTimeout(300)

await page.getByRole('button', { name: '全不选' }).click()
const downloadPromise = page.waitForEvent('download', { timeout: 15000 })
await page.getByRole('button', { name: '导出 GLB' }).click()
const download = await downloadPromise
const poseExport = join(outputDir, 'browser-pose-export.glb')
await download.saveAs(poseExport)
console.log(`[pose] exported ${download.suggestedFilename()} -> ${poseExport}`)
await page.screenshot({ path: join(outputDir, 'pose-export-state.png') })

console.log(`[pose] browser errors: ${errors.length === 0 ? 'none' : errors.join(' | ')}`)
for (const failure of failures) {
  console.log(`[pose] FAILED: ${failure}`)
}

await browser.close()
process.exit(errors.length > 0 || failures.length > 0 ? 1 : 0)

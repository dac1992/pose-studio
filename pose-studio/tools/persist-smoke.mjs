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
})
const page = await context.newPage()

const errors = []
const failures = []
page.on('pageerror', (error) => errors.push(error.message))
page.on('console', (message) => {
  if (message.type() === 'error') {
    errors.push(message.text())
  }
})

function check(condition, message) {
  if (!condition) {
    failures.push(message)
  }
}

function near(value, expected, tolerance = 0.01) {
  return Math.abs(Number(value) - expected) <= tolerance
}

async function reload() {
  await page.reload({ waitUntil: 'networkidle' })
  await page.waitForTimeout(2200)
}

await page.goto('http://localhost:5173/', { waitUntil: 'networkidle' })
await page.waitForTimeout(2500)

const leftPanel = page.locator('aside').first()
const boneSelect = page.getByRole('combobox', { name: '骨骼' })
const spineInput = page.getByRole('spinbutton', {
  name: '腰部 X 旋转数值',
})
const rootYInput = page.getByRole('spinbutton', {
  name: '根位移 Y',
})
const faceSwitch = page.getByRole('switch', {
  name: '显示面部朝向块',
})
const colorInput = page.getByRole('textbox', {
  name: '颜色 HEX 值',
})

check(
  (await leftPanel.getByText('还没有保存的姿势').count()) === 1,
  'saved pose list should start empty',
)

async function readLeftIndexZ() {
  await boneSelect.selectOption('mixamorig:LeftHandIndex1')
  await page.waitForTimeout(120)
  return Number(
    await page
      .getByRole('spinbutton', {
        name: '左手食指1 Z 旋转数值',
      })
      .inputValue(),
  )
}

await boneSelect.selectOption('mixamorig:Spine')
await page.waitForTimeout(150)
await spineInput.fill('30')
await spineInput.press('Enter')
await page.waitForTimeout(200)
await rootYInput.fill('0.5')
await rootYInput.press('Enter')
await page.waitForTimeout(250)
await page.getByRole('button', { name: '握拳', exact: true }).click()
await page.waitForTimeout(250)
const savedFingerZ = await readLeftIndexZ()
check(near(savedFingerZ, -50, 2), `left fist not applied: ${savedFingerZ}`)

await leftPanel.getByRole('textbox', { name: '姿势名称' }).fill('跨体型姿势')
await leftPanel.getByRole('button', { name: '保存当前姿势' }).click()
await page.waitForTimeout(350)
check(
  (await leftPanel.getByRole('status').innerText()).includes('已保存'),
  'save pose notice missing',
)
check(
  (await leftPanel.getByRole('button', {
    name: '加载 跨体型姿势',
  }).count()) === 1,
  'saved pose item missing',
)

await leftPanel.getByRole('button', { name: '女 1.68m' }).click()
await page.waitForTimeout(500)
await leftPanel.getByRole('button', { name: '加载 跨体型姿势' }).click()
await page.waitForTimeout(500)

const loadedRootY = await rootYInput.inputValue()
const loadedSpine = await boneSelect.inputValue()
await boneSelect.selectOption('mixamorig:Spine')
await page.waitForTimeout(150)
const loadedSpineX = await spineInput.inputValue()
console.log(
  `[persist] loaded on female rootY=${loadedRootY} spineX=${loadedSpineX} selected=${loadedSpine}`,
)
check(
  near(loadedRootY, (0.5 * 1.68) / 1.8, 0.01),
  `cross-preset root Y wrong: ${loadedRootY}`,
)
check(near(loadedSpineX, 30, 0.01), `spine rotation lost: ${loadedSpineX}`)
const loadedFingerZ = await readLeftIndexZ()
console.log(`[persist] loaded finger Z=${loadedFingerZ}`)
check(
  near(loadedFingerZ, -50, 2),
  `finger state lost across preset: ${loadedFingerZ}`,
)

await colorInput.fill('#00FF00')
await colorInput.press('Enter')
await page.waitForTimeout(300)
if ((await faceSwitch.getAttribute('aria-checked')) === 'true') {
  await faceSwitch.click()
  await page.waitForTimeout(250)
}
check(
  (await faceSwitch.getAttribute('aria-checked')) === 'false',
  'face marker toggle failed',
)

await page.screenshot({ path: join(outputDir, 'persist-saved.png') })
await reload()

const reloadedPreset = await leftPanel
  .getByRole('button', { name: '女 1.68m' })
  .getAttribute('aria-pressed')
const reloadedColor = await colorInput.inputValue()
const reloadedFace = await faceSwitch.getAttribute('aria-checked')
await boneSelect.selectOption('mixamorig:Spine')
await page.waitForTimeout(150)
const reloadedSpineX = await spineInput.inputValue()
const reloadedRootY = await rootYInput.inputValue()
const reloadedSaved = await leftPanel.getByRole('button', {
  name: '加载 跨体型姿势',
}).count()
console.log(
  `[persist] reloaded preset=${reloadedPreset} color=${reloadedColor} face=${reloadedFace} spineX=${reloadedSpineX} rootY=${reloadedRootY} saved=${reloadedSaved}`,
)
check(reloadedPreset === 'true', 'preset not restored after reload')
check(
  reloadedColor.toLowerCase() === '#00ff00',
  `color not restored: ${reloadedColor}`,
)
check(reloadedFace === 'false', 'face marker not restored')
check(near(reloadedSpineX, 30, 0.01), `pose not restored: ${reloadedSpineX}`)
check(
  near(reloadedRootY, (0.5 * 1.68) / 1.8, 0.01),
  `root offset not restored: ${reloadedRootY}`,
)
check(reloadedSaved === 1, 'saved pose list not restored')
const reloadedFingerZ = await readLeftIndexZ()
console.log(`[persist] reloaded finger Z=${reloadedFingerZ}`)
check(
  near(reloadedFingerZ, -50, 2),
  `finger state not restored: ${reloadedFingerZ}`,
)

await leftPanel.getByRole('textbox', { name: '姿势名称' }).fill('跨体型姿势')
await leftPanel.getByRole('button', { name: '保存当前姿势' }).click()
await page.waitForTimeout(300)
check(
  (await leftPanel.getByRole('status').innerText()).includes('同名'),
  'duplicate name warning missing',
)
await leftPanel.getByRole('button', { name: '覆盖' }).click()
await page.waitForTimeout(300)
check(
  (await leftPanel.getByRole('button', {
    name: '加载 跨体型姿势',
  }).count()) === 1,
  'overwrite created a duplicate',
)

await leftPanel
  .getByRole('button', { name: '重命名 跨体型姿势' })
  .click()
await leftPanel
  .getByRole('textbox', { name: '重命名 跨体型姿势' })
  .fill('新姿势')
await leftPanel.getByRole('button', { name: '确定' }).click()
await page.waitForTimeout(300)
check(
  (await leftPanel.getByRole('button', {
    name: '加载 新姿势',
  }).count()) === 1,
  'rename failed',
)

await leftPanel.getByRole('button', { name: '删除 新姿势' }).click()
await page.waitForTimeout(150)
await leftPanel.getByRole('button', { name: '删除', exact: true }).click()
await page.waitForTimeout(300)
check(
  (await leftPanel.getByText('还没有保存的姿势').count()) === 1,
  'delete failed',
)

await leftPanel.getByRole('textbox', { name: '姿势名称' }).fill('恢复测试')
await leftPanel.getByRole('button', { name: '保存当前姿势' }).click()
await page.waitForTimeout(300)

await leftPanel.getByRole('button', { name: '恢复默认' }).click()
await page.waitForTimeout(150)
await leftPanel.getByRole('button', { name: '确认' }).click()
await page.waitForTimeout(600)

const resetPreset = await leftPanel
  .getByRole('button', { name: '男 1.80m' })
  .getAttribute('aria-pressed')
const resetColor = await colorInput.inputValue()
const resetFace = await faceSwitch.getAttribute('aria-checked')
const resetRootY = await rootYInput.inputValue()
await boneSelect.selectOption('mixamorig:Spine')
await page.waitForTimeout(150)
const resetSpineX = await spineInput.inputValue()
const keptSaved = await leftPanel.getByRole('button', {
  name: '加载 恢复测试',
}).count()
console.log(
  `[persist] reset preset=${resetPreset} color=${resetColor} face=${resetFace} rootY=${resetRootY} spineX=${resetSpineX} saved=${keptSaved}`,
)
check(resetPreset === 'true', 'reset did not restore male preset')
check(
  resetColor.toLowerCase() === '#2f6bff',
  `reset color wrong: ${resetColor}`,
)
check(resetFace === 'true', 'reset did not restore face marker')
check(near(resetRootY, 0, 0.01), `reset root Y wrong: ${resetRootY}`)
check(near(resetSpineX, 0, 0.01), `reset pose wrong: ${resetSpineX}`)
const resetFingerZ = await readLeftIndexZ()
check(near(resetFingerZ, 0, 2), `reset finger wrong: ${resetFingerZ}`)
check(keptSaved === 1, 'reset removed saved poses')
await page.screenshot({ path: join(outputDir, 'persist-reset.png') })

await page.evaluate(() => {
  localStorage.setItem('pose-studio:pose', '{not-json')
})
await reload()

const corruptedRootY = await rootYInput.inputValue()
await boneSelect.selectOption('mixamorig:Spine')
await page.waitForTimeout(150)
const corruptedSpineX = await spineInput.inputValue()
const corruptedSaved = await leftPanel.getByRole('button', {
  name: '加载 恢复测试',
}).count()
console.log(
  `[persist] corrupted rootY=${corruptedRootY} spineX=${corruptedSpineX} saved=${corruptedSaved} errors=${errors.length}`,
)
check(near(corruptedRootY, 0, 0.01), 'corrupted pose did not fall back')
check(near(corruptedSpineX, 0, 0.01), 'corrupted pose left bones dirty')
check(corruptedSaved === 1, 'corrupted pose wiped saved poses')
const corruptedFingerZ = await readLeftIndexZ()
check(near(corruptedFingerZ, 0, 2), `corrupted finger dirty: ${corruptedFingerZ}`)

const storedVersion = await page.evaluate(() => {
  const raw = localStorage.getItem('pose-studio:saved-poses')
  if (!raw) {
    return null
  }
  return JSON.parse(raw).version ?? null
})
console.log(`[persist] stored saved-pose version=${storedVersion}`)
check(storedVersion === 1, `storage version wrong: ${storedVersion}`)

console.log(
  `[persist] browser errors: ${errors.length === 0 ? 'none' : errors.join(' | ')}`,
)
for (const failure of failures) {
  console.log(`[persist] FAILED: ${failure}`)
}

await browser.close()
process.exit(errors.length > 0 || failures.length > 0 ? 1 : 0)

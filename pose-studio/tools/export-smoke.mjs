import { execFileSync } from 'node:child_process'
import { mkdir } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { chromium } from 'playwright-core'

const here = dirname(fileURLToPath(import.meta.url))
const outputDir = join(here, 'output')
const projectRoot = join(here, '..')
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

function assertGlb(path, expected) {
  const args = [
    'tools/validate-glb.mjs',
    path,
    '--expect-animations',
    String(expected.animations),
    '--expect-meshes',
    String(expected.meshes),
    '--expect-nodes',
    String(expected.nodes),
    '--expect-skins',
  ]
  try {
    const output = execFileSync(process.execPath, args, {
      cwd: projectRoot,
      encoding: 'utf8',
    })
    console.log(output.trim().split('\n').slice(0, 2).join('\n'))
  } catch (error) {
    const stderr = String(error.stderr ?? error.message)
    failures.push(`GLB assertion failed: ${path}\n${stderr}`)
  }
}

await page.goto('http://localhost:5173/', { waitUntil: 'networkidle' })
await page.waitForTimeout(2500)

const actionPanel = page.locator('aside').first()
const exportPanel = page.locator('aside').nth(1)

await actionPanel.getByRole('button', { name: /走路/ }).click()
await page.waitForTimeout(1200)

const filenameInput = exportPanel.getByLabel('文件名')
await filenameInput.fill('browser-hero')

const exportButton = exportPanel.getByRole('button', { name: '导出 GLB' })
const downloadPromise = page.waitForEvent('download', {
  timeout: 240000,
})
await exportButton.click()
const download = await downloadPromise
const animatedPath = join(outputDir, 'browser-animated.glb')
await download.saveAs(animatedPath)
assertGlb(animatedPath, { animations: 17, meshes: 2, nodes: 56 })
check(
  download.suggestedFilename() === 'browser-hero.glb',
  `unexpected filename: ${download.suggestedFilename()}`,
)
const boneSelect = page.getByRole('combobox', { name: '骨骼' })
const selectedAfterExport = await boneSelect.inputValue()
check(
  selectedAfterExport === 'mixamorig:Hips',
  `bone names not restored after export: ${selectedAfterExport}`,
)
const status = await exportPanel.getByRole('status').innerText()
console.log(`[export] ${download.suggestedFilename()} status=${status}`)
check(status.includes('17 个动作'), `expected 17 actions: ${status}`)

const playButton = page.getByRole('button', { name: '播放' })
check(
  (await playButton.count()) === 1,
  'animation was not captured before export',
)

const faceCheckbox = exportPanel.getByRole('checkbox', {
  name: '包含面部朝向块',
})
await faceCheckbox.uncheck()
const downloadNoFacePromise = page.waitForEvent('download', {
  timeout: 240000,
})
await exportButton.click()
const downloadNoFace = await downloadNoFacePromise
const noFacePath = join(outputDir, 'browser-no-face.glb')
await downloadNoFace.saveAs(noFacePath)
assertGlb(noFacePath, { animations: 17, meshes: 1, nodes: 55 })
console.log(`[export] ${downloadNoFace.suggestedFilename()}`)

await exportPanel.getByRole('button', { name: '全不选' }).click()
const currentPosePromise = page.waitForEvent('download', {
  timeout: 240000,
})
await exportButton.click()
const currentPoseDownload = await currentPosePromise
const currentPosePath = join(outputDir, 'browser-current-pose.glb')
await currentPoseDownload.saveAs(currentPosePath)
assertGlb(currentPosePath, { animations: 1, meshes: 1, nodes: 55 })
const currentStatus = await exportPanel
  .getByRole('status')
  .innerText()
console.log(
  `[export] ${currentPoseDownload.suggestedFilename()} status=${currentStatus}`,
)
check(
  currentStatus.includes('1 个动作'),
  `expected 1 animation for current-pose export: ${currentStatus}`,
)

console.log(
  `[export] browser errors: ${errors.length === 0 ? 'none' : errors.join(' | ')}`,
)
for (const failure of failures) {
  console.log(`[export] FAILED: ${failure}`)
}

await browser.close()
process.exit(errors.length > 0 || failures.length > 0 ? 1 : 0)

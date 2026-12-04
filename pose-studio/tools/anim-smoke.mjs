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
  await page.waitForTimeout(350)
}

async function waitForProgress(progress, min = 0.01, timeoutMs = 45000) {
  const start = Date.now()
  while (Date.now() - start < timeoutMs) {
    const value = Number(await progress.inputValue())
    if (value > min) {
      return value
    }
    await page.waitForTimeout(500)
  }
  return Number(await progress.inputValue())
}

await page.goto('http://localhost:5173/', { waitUntil: 'networkidle' })
await page.waitForTimeout(2500)

const progress = page.getByRole('slider', { name: '动作进度' })

await page.getByRole('button', { name: /站立待机/ }).click()
const idleProgress = await waitForProgress(progress)
console.log(`[anim] idle progress=${idleProgress.toFixed(3)}`)
check(idleProgress > 0.01, 'idle animation did not start')

const idleBefore = Number(await progress.inputValue())
await page.waitForTimeout(500)
const idleAfter = Number(await progress.inputValue())
console.log(
  `[anim] idle advance ${idleBefore.toFixed(3)} -> ${idleAfter.toFixed(3)}`,
)
check(idleAfter !== idleBefore, 'idle animation did not advance')

await page.locator('canvas').screenshot({
  path: join(outputDir, 'anim-idle-1.png'),
})
await page.waitForTimeout(600)
await page.locator('canvas').screenshot({
  path: join(outputDir, 'anim-idle-2.png'),
})

await page.getByRole('button', { name: '暂停' }).click()
const paused1 = Number(await progress.inputValue())
await page.waitForTimeout(700)
const paused2 = Number(await progress.inputValue())
console.log(`[anim] pause ${paused1.toFixed(3)} -> ${paused2.toFixed(3)}`)
check(near(paused1, paused2, 0.02), 'pause did not stop progress')

await setRange(progress, 0.5)
const seeked = Number(await progress.inputValue())
console.log(`[anim] seek (paused) progress=${seeked.toFixed(3)}`)
check(near(seeked, 0.5, 0.05), 'seek did not apply')

await page.getByRole('button', { name: '播放' }).click()
await page.waitForTimeout(700)
const resumed = Number(await progress.inputValue())
console.log(`[anim] resumed progress=${resumed.toFixed(3)}`)
check(resumed > seeked, 'play did not resume progress')

await page.getByRole('button', { name: '循环' }).click()
let loopFinished = false
for (let index = 0; index < 40; index += 1) {
  const value = Number(await progress.inputValue())
  if (value >= 0.999) {
    loopFinished = true
    break
  }
  await page.waitForTimeout(500)
}
console.log(
  `[anim] loop off finished=${loopFinished} progress=${Number(await progress.inputValue()).toFixed(3)}`,
)
check(loopFinished, 'loop-off animation did not finish')
await page.getByRole('button', { name: '循环' }).click()
await page.getByRole('button', { name: '播放' }).click()
await page.waitForTimeout(700)
const replay = Number(await progress.inputValue())
console.log(`[anim] replay progress=${replay.toFixed(3)}`)
check(replay > 0.01, 'replay after finish failed')

await page.getByRole('button', { name: /走路/ }).click()
const walkProgress = await waitForProgress(progress)
console.log(`[anim] walk progress=${walkProgress.toFixed(3)}`)
check(walkProgress > 0.01, 'walk animation did not start')
await page.locator('canvas').screenshot({
  path: join(outputDir, 'anim-walk.png'),
})

const loopButton = page.getByRole('button', { name: '循环' })
await loopButton.click()
await page.waitForTimeout(200)
const loopOff = await loopButton.getAttribute('aria-pressed')
check(loopOff === 'false', 'loop toggle did not turn off')

await page.getByRole('combobox', { name: '速度' }).selectOption('2')
await setRange(page.getByRole('slider', { name: '动作混合时长' }), 0.1)
console.log('[anim] speed=2 crossfade=0.1')

await page.getByRole('combobox', { name: '骨骼' }).selectOption('mixamorig:Spine')
await page.waitForTimeout(200)
const spineInput = page.getByRole('spinbutton', {
  name: '腰部 X 旋转数值',
})
await spineInput.fill('30')
await spineInput.press('Enter')
await page.waitForTimeout(500)

const playButton = page.getByRole('button', { name: '播放' })
const spineValue = await spineInput.inputValue()
const rootY = Number(
  await page
    .getByRole('spinbutton', { name: '根位移 Y' })
    .inputValue(),
)
console.log(
  `[anim] manual edit spine=${spineValue} rootY=${rootY.toFixed(3)} playButtons=${await playButton.count()}`,
)
check(near(spineValue, 30, 1), 'manual edit did not apply after animation')
check(
  (await playButton.count()) === 1,
  'animation did not pause on manual edit',
)
check(
  Math.abs(rootY) > 0.005,
  'animation frame was not captured on manual edit',
)
await page.screenshot({ path: join(outputDir, 'anim-manual.png') })

await page.getByRole('button', { name: '播放' }).click()
await page.waitForTimeout(400)
await page.getByRole('combobox', { name: '骨骼' }).selectOption('mixamorig:Spine')
const dragSpine = page.getByRole('spinbutton', {
  name: '腰部 X 旋转数值',
})
await dragSpine.focus()
await dragSpine.fill('10')
await dragSpine.fill('20')
await dragSpine.fill('30')
await dragSpine.press('Enter')
await page.waitForTimeout(400)
await page.getByRole('button', { name: '撤销', exact: true }).click()
await page.waitForTimeout(400)
const spineAfterUndo = Number(await dragSpine.inputValue())
const rootYAfterUndo = Number(
  await page
    .getByRole('spinbutton', { name: '根位移 Y' })
    .inputValue(),
)
console.log(
  `[anim] drag undo spine=${spineAfterUndo} rootY=${rootYAfterUndo.toFixed(3)}`,
)
check(
  Math.abs(spineAfterUndo - 20) > 1,
  'drag was split into multiple undo steps',
)
check(
  Math.abs(rootYAfterUndo) > 0.005,
  'captured frame missing after drag undo',
)

await page.getByRole('button', { name: /跑步/ }).click()
const runProgress = await waitForProgress(progress)
console.log(`[anim] run progress=${runProgress.toFixed(3)}`)
check(runProgress > 0.01, 'run animation did not start')
await page.locator('canvas').screenshot({
  path: join(outputDir, 'anim-run.png'),
})

await page.getByRole('button', { name: /说话/ }).click()
const talkProgress = await waitForProgress(progress)
console.log(`[anim] talk progress=${talkProgress.toFixed(3)}`)
check(talkProgress > 0.01, 'talk animation did not start')
await page.locator('canvas').screenshot({
  path: join(outputDir, 'anim-talk.png'),
})

await page.getByRole('button', { name: '少 1.20m' }).click()
await page.waitForTimeout(1800)
const childPressed = await page
  .getByRole('button', { name: '少 1.20m' })
  .getAttribute('aria-pressed')
console.log(`[anim] child selected=${childPressed}`)
await page.screenshot({ path: join(outputDir, 'anim-child.png') })
check(childPressed === 'true', 'child character was not selected')

console.log(
  `[anim] browser errors: ${errors.length === 0 ? 'none' : errors.join(' | ')}`,
)
for (const failure of failures) {
  console.log(`[anim] FAILED: ${failure}`)
}

await browser.close()
process.exit(errors.length > 0 || failures.length > 0 ? 1 : 0)

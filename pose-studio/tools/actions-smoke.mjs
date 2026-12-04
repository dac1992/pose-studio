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

async function waitForProgress(progress, timeoutMs = 60000) {
  const start = Date.now()
  while (Date.now() - start < timeoutMs) {
    const value = Number(await progress.inputValue())
    if (value > 0.005) {
      return value
    }
    await page.waitForTimeout(500)
  }
  return Number(await progress.inputValue())
}

await page.goto('http://localhost:5173/', { waitUntil: 'networkidle' })
await page.waitForTimeout(2500)

const actions = [
  { id: 'idle', label: '站立待机' },
  { id: 'walk', label: '走路' },
  { id: 'run', label: '跑步' },
  { id: 'sit', label: '坐下' },
  { id: 'lie', label: '躺下' },
  { id: 'talk', label: '说话' },
  { id: 'wave', label: '挥手' },
  { id: 'nod', label: '点头' },
  { id: 'shake_head', label: '摇头' },
  { id: 'think', label: '托腮思考' },
  { id: 'arms_crossed', label: '抱臂' },
  { id: 'cry', label: '捂脸哭' },
  { id: 'angry', label: '生气握拳' },
  { id: 'point', label: '指人' },
  { id: 'punch', label: '出拳' },
  { id: 'hit_ground', label: '受击倒地' },
]

const progress = page.getByRole('slider', { name: '动作进度' })
const actionPanel = page.locator('aside').first()

for (const action of actions) {
  await actionPanel
    .getByRole('button', { name: new RegExp(action.label) })
    .click()
  const value = await waitForProgress(progress)
  console.log(`[actions] ${action.id} progress=${value.toFixed(3)}`)
  check(value > 0.005, `action ${action.id} did not play`)
  await page.waitForTimeout(450)
  await page.screenshot({
    path: join(outputDir, `action-${action.id}.png`),
  })
}

console.log(
  `[actions] browser errors: ${errors.length === 0 ? 'none' : errors.join(' | ')}`,
)
for (const failure of failures) {
  console.log(`[actions] FAILED: ${failure}`)
}

await browser.close()
process.exit(errors.length > 0 || failures.length > 0 ? 1 : 0)

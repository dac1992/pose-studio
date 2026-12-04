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
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } })
const errors = []
page.on('pageerror', (error) => errors.push(error.message))

await page.goto('http://localhost:5173/', { waitUntil: 'networkidle' })
await page.waitForTimeout(2500)

const canvas = page.locator('canvas')
const box = await canvas.boundingBox()
if (!box) {
  console.log('[orbit] FAILED: canvas not found')
  process.exit(1)
}

const before = await canvas.screenshot()
await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2)
await page.mouse.down()
await page.mouse.move(
  box.x + box.width / 2 + 220,
  box.y + box.height / 2 - 40,
  { steps: 12 },
)
await page.mouse.up()
await page.waitForTimeout(600)
const after = await canvas.screenshot()

const changed = !before.equals(after)
console.log(`[orbit] canvas changed=${changed}`)
console.log(
  `[orbit] page errors: ${errors.length === 0 ? 'none' : errors.join(' | ')}`,
)
await page.screenshot({ path: join(outputDir, 'orbit-after.png') })

await browser.close()
process.exit(changed && errors.length === 0 ? 0 : 1)

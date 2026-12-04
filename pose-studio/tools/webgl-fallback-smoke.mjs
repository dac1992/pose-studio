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
  args: [
    '--disable-webgl',
    '--disable-gpu',
    '--disable-software-rasterizer',
  ],
})
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } })

const errors = []
page.on('pageerror', (error) => {
  errors.push(error.message)
})

await page.goto('http://localhost:5173/', { waitUntil: 'networkidle' })
await page.waitForTimeout(2500)

const fallbackCount = await page.getByText('3D 视图无法启动').count()
const leftPanel = await page.locator('aside').first().innerText()
const hasShell = leftPanel.includes('角色') && leftPanel.includes('动作库')
const passed = fallbackCount === 1 && hasShell && errors.length === 0

console.log(`[webgl] fallback=${fallbackCount} shell=${hasShell}`)
console.log(
  `[webgl] page errors: ${errors.length === 0 ? 'none' : errors.join(' | ')}`,
)

await page.screenshot({
  path: join(outputDir, 'webgl-fallback.png'),
})

await browser.close()
process.exit(passed ? 0 : 1)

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
page.on('pageerror', (error) => errors.push(`pageerror: ${error.message}`))
page.on('console', (message) => {
  if (message.type() === 'error') {
    errors.push(`console: ${message.text()}`)
  }
})

await page.goto('http://localhost:5173/', { waitUntil: 'networkidle' })
await page.waitForTimeout(2500)

const presets = [
  { label: '女 1.68m', file: 'preset-female.png' },
  { label: '老 1.72m', file: 'preset-old.png' },
  { label: '少 1.20m', file: 'preset-child.png' },
  { label: '男 1.80m', file: 'preset-male.png' },
]

for (const preset of presets) {
  await page.getByRole('button', { name: preset.label }).click()
  await page.waitForTimeout(700)
  await page.screenshot({ path: join(outputDir, preset.file) })
  console.log(`[smoke] switched to ${preset.label}`)
}

await page.getByRole('button', { name: '使用老的默认颜色' }).click()
await page.waitForTimeout(200)

const hexInput = page.getByRole('textbox', { name: '颜色 HEX 值' })
const customColor = await hexInput.inputValue()
await page.getByRole('button', { name: '女 1.68m' }).click()
await page.waitForTimeout(500)
const femaleColor = await hexInput.inputValue()
await page.getByRole('button', { name: '男 1.80m' }).click()
await page.waitForTimeout(500)
const restoredColor = await hexInput.inputValue()
console.log(
  `[smoke] color memory: male=${customColor} female=${femaleColor} maleAgain=${restoredColor}`,
)

if (customColor.toLowerCase() !== restoredColor.toLowerCase()) {
  errors.push('color was not restored after switching presets')
}

async function exportTo(path) {
  await page.getByRole('button', { name: '全不选' }).click()
  const downloadPromise = page.waitForEvent('download', { timeout: 15000 })
  await page.getByRole('button', { name: '导出 GLB' }).click()
  const download = await downloadPromise
  await download.saveAs(path)
  console.log(`[smoke] exported ${download.suggestedFilename()} -> ${path}`)
}

const marker = page.getByRole('switch', { name: '显示面部朝向块' })
const before = await marker.getAttribute('aria-checked')
await marker.click()
await page.waitForTimeout(500)
const after = await marker.getAttribute('aria-checked')
await page.screenshot({ path: join(outputDir, 'marker-off.png') })
console.log(`[smoke] face marker ${before} -> ${after}`)

await exportTo(join(outputDir, 'browser-export-no-marker.glb'))

await marker.click()
await page.waitForTimeout(300)
console.log('[smoke] face marker back on')
await exportTo(join(outputDir, 'browser-export.glb'))

const canvas = await page.evaluate(() => {
  const element = document.querySelector('canvas')
  if (!element) {
    return null
  }
  const gl = element.getContext('webgl2') ?? element.getContext('webgl')
  return {
    width: element.width,
    height: element.height,
    hasContext: Boolean(gl),
  }
})
console.log('[smoke] canvas', canvas)

if (errors.length > 0) {
  console.log(`[smoke] browser errors (${errors.length}):`)
  for (const error of errors) {
    console.log(`  - ${error}`)
  }
} else {
  console.log('[smoke] browser errors: none')
}

await browser.close()
process.exit(errors.length > 0 ? 1 : 0)

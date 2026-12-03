import { mkdir } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { chromium } from 'playwright-core'

const here = dirname(fileURLToPath(import.meta.url))
const outputDir = join(here, 'output')
await mkdir(outputDir, { recursive: true })

const url = process.argv[2] ?? 'http://localhost:5173/'
const output = join(outputDir, 'ui-phase2.png')

const browser = await chromium.launch({
  channel: 'chrome',
  headless: true,
  args: ['--enable-unsafe-swiftshader', '--use-angle=swiftshader'],
})

const page = await browser.newPage({ viewport: { width: 1440, height: 900 } })

page.on('console', (message) => {
  console.log(`[console:${message.type()}] ${message.text()}`)
})
page.on('pageerror', (error) => {
  console.log(`[pageerror] ${error.message}`)
})

await page.goto(url, { waitUntil: 'networkidle' })
await page.waitForTimeout(4000)

const canvasInfo = await page.evaluate(() => {
  const canvas = document.querySelector('canvas')
  if (!canvas) {
    return null
  }
  const gl =
    canvas.getContext('webgl2') ??
    canvas.getContext('webgl') ??
    canvas.getContext('experimental-webgl')
  return {
    width: canvas.width,
    height: canvas.height,
    hasContext: Boolean(gl),
    renderer: gl ? gl.getParameter(gl.RENDERER) : null,
  }
})

console.log('[canvas]', canvasInfo)
await page.screenshot({ path: output })
console.log(`[screenshot] ${output}`)

await browser.close()

import { readdir, readFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { validateBytes } from 'gltf-validator'

const here = dirname(fileURLToPath(import.meta.url))
const outputDir = join(here, 'output')

async function resolveFiles() {
  const explicit = process.argv.slice(2)
  if (explicit.length > 0) {
    return explicit
  }

  const entries = await readdir(outputDir).catch(() => [])
  return entries
    .filter((entry) => entry.toLowerCase().endsWith('.glb'))
    .map((entry) => join(outputDir, entry))
}

const files = await resolveFiles()

if (files.length === 0) {
  console.error('[validate] no GLB files found. Run `npm run export:samples` first.')
  process.exit(2)
}

let failed = false

for (const file of files) {
  const bytes = await readFile(file)
  const report = await validateBytes(new Uint8Array(bytes), { uri: file })
  const { numErrors, numWarnings, numInfos, numHints } = report.issues

  console.log(
    `[validate] ${file} errors=${numErrors} warnings=${numWarnings} infos=${numInfos} hints=${numHints}`,
  )
  console.log(
    `[validate] drawCalls=${report.info.drawCallCount} vertices=${report.info.totalVertexCount} triangles=${report.info.totalTriangleCount} skins=${report.info.hasSkins} animations=${report.info.animationCount}`,
  )

  if (numErrors > 0) {
    failed = true
  }

  for (const issue of report.issues.messages.filter((item) => item.severity <= 1)) {
    const level = issue.severity === 0 ? 'error' : 'warning'
    console.log(`  - [${level}] ${issue.code}: ${issue.message}`)
  }
}

process.exit(failed ? 1 : 0)

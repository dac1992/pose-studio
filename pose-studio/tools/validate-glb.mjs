import { readdir, readFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { validateBytes } from 'gltf-validator'

const here = dirname(fileURLToPath(import.meta.url))
const outputDir = join(here, 'output')

const rawArgs = process.argv.slice(2)
const files = []
const expectations = {
  animations: null,
  meshes: null,
  nodes: null,
  skins: false,
}
let failed = false

for (let index = 0; index < rawArgs.length; index += 1) {
  const arg = rawArgs[index]
  if (arg === '--expect-animations') {
    expectations.animations = Number(rawArgs[++index])
  } else if (arg === '--expect-meshes') {
    expectations.meshes = Number(rawArgs[++index])
  } else if (arg === '--expect-nodes') {
    expectations.nodes = Number(rawArgs[++index])
  } else if (arg === '--expect-skins') {
    expectations.skins = true
  } else {
    files.push(arg)
  }
}

for (const name of ['animations', 'meshes', 'nodes']) {
  const value = expectations[name]
  if (value !== null && !Number.isFinite(value)) {
    console.error(`[validate] invalid --expect-${name}: ${value}`)
    process.exit(2)
  }
}

async function resolveFiles() {
  if (files.length > 0) {
    return files
  }

  const entries = await readdir(outputDir).catch(() => [])
  return entries
    .filter((entry) => entry.toLowerCase().endsWith('.glb'))
    .map((entry) => join(outputDir, entry))
}

function parseGlbJson(bytes) {
  const view = new DataView(
    bytes.buffer,
    bytes.byteOffset,
    bytes.byteLength,
  )
  if (view.getUint32(0, true) !== 0x46546c67) {
    return null
  }
  const jsonLength = view.getUint32(12, true)
  const jsonType = view.getUint32(16, true)
  if (jsonType !== 0x4e4f534a) {
    return null
  }
  const jsonBytes = bytes.subarray(20, 20 + jsonLength)
  return JSON.parse(new TextDecoder().decode(jsonBytes))
}

function checkValue(label, actual, expected) {
  if (expected === null) {
    return
  }
  if (actual !== expected) {
    failed = true
    console.log(`  - [assert] ${label}: expected ${expected}, got ${actual}`)
  }
}

const resolvedFiles = await resolveFiles()
if (resolvedFiles.length === 0) {
  console.error('[validate] no GLB files found. Run `npm run export:samples` first.')
  process.exit(2)
}

for (const file of resolvedFiles) {
  const bytes = await readFile(file)
  const report = await validateBytes(new Uint8Array(bytes), { uri: file })
  const { numErrors, numWarnings, numInfos, numHints } = report.issues
  const json = parseGlbJson(bytes)
  const meshCount = json?.meshes?.length ?? 0
  const nodeCount = json?.nodes?.length ?? 0
  const animationCount =
    json?.animations?.length ?? report.info.animationCount

  console.log(
    `[validate] ${file} errors=${numErrors} warnings=${numWarnings} infos=${numInfos} hints=${numHints}`,
  )
  console.log(
    `[validate] drawCalls=${report.info.drawCallCount} vertices=${report.info.totalVertexCount} triangles=${report.info.totalTriangleCount} skins=${report.info.hasSkins} animations=${animationCount} meshes=${meshCount} nodes=${nodeCount}`,
  )

  if (numErrors > 0) {
    failed = true
  }
  checkValue('animations', animationCount, expectations.animations)
  checkValue('meshes', meshCount, expectations.meshes)
  checkValue('nodes', nodeCount, expectations.nodes)
  if (expectations.skins && !report.info.hasSkins) {
    failed = true
    console.log('  - [assert] skins: expected true, got false')
  }

  for (const issue of report.issues.messages.filter((item) => item.severity <= 1)) {
    const level = issue.severity === 0 ? 'error' : 'warning'
    console.log(`  - [${level}] ${issue.code}: ${issue.message}`)
  }
}

process.exit(failed ? 1 : 0)

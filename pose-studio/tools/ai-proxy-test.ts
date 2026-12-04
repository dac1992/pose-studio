import { createServer } from 'node:http'
import type { AddressInfo } from 'node:net'
import { createApp } from '../server/app'
import { chatCompletion } from '../server/ai/client'
import { normalizeGesture } from '../shared/gestures'

const VALID_POSE = JSON.stringify({
  root: { position: [0, -0.35, 0] },
  bones: {
    Hips: [10, 0, 0],
    LeftUpperArm: [0, 0, -40],
    'mixamorig:RightArm': [0, 0, 20],
    'mixamorig:Spine': [999, 0, 0],
    NotABone: [1, 2, 3],
    Broken: 'oops',
  },
  gesture: '张开',
  fingers: { LeftHand: '握拳', RightHand: 'open' },
})

let chatMode: 'valid' | 'invalid' | 'html' | 'gesture' = 'valid'
let rejectJsonMode = false
let chatRequests = 0
let jsonModeRequests = 0
const failures: string[] = []

function check(condition: boolean, message: string) {
  if (!condition) {
    failures.push(message)
  }
}

const fake = createServer((req, res) => {
  if (req.url === '/v1/models') {
    const session = req.headers['x-opencode-session']
    check(
      typeof session === 'string' && session.startsWith('ses_'),
      'missing x-opencode-session header',
    )
    check(
      req.headers['user-agent'] === 'pose-studio/0.1',
      'missing custom user-agent',
    )
    if (req.headers.authorization !== 'Bearer test-key') {
      res.writeHead(401, { 'Content-Type': 'application/json' })
      res.end(JSON.stringify({ error: { message: 'bad key' } }))
      return
    }
    res.writeHead(200, { 'Content-Type': 'application/json' })
    res.end(
      JSON.stringify({
        data: [{ id: 'test-model' }, { id: 'other-model' }],
      }),
    )
    return
  }

  if (req.url === '/v1/chat/completions') {
    chatRequests += 1
    let rawBody = ''
    req.on('data', (chunk: Buffer) => {
      rawBody += chunk.toString()
    })
    req.on('end', () => {
      let jsonMode = false
      try {
        const payload = JSON.parse(rawBody) as {
          response_format?: { type?: string }
        }
        jsonMode = payload.response_format?.type === 'json_object'
      } catch {
        jsonMode = false
      }
      if (jsonMode) {
        jsonModeRequests += 1
      }

      if (jsonMode && rejectJsonMode) {
        res.writeHead(400, { 'Content-Type': 'application/json' })
        res.end(
          JSON.stringify({
            error: { message: 'response_format is not supported' },
          }),
        )
        return
      }

      if (chatMode === 'html') {
        res.writeHead(200, { 'Content-Type': 'text/html' })
        res.end('<html><body>not json</body></html>')
        return
      }

      const content =
        chatMode === 'valid'
          ? VALID_POSE
          : chatMode === 'gesture'
            ? '{"gesture":"relaxed"}'
            : '抱歉，我不能返回 JSON。'
      res.writeHead(200, { 'Content-Type': 'application/json' })
      res.end(
        JSON.stringify({
          choices: [{ message: { content } }],
        }),
      )
    })
    return
  }

  res.writeHead(404)
  res.end()
})

await new Promise<void>((resolve) =>
  fake.listen(0, '127.0.0.1', resolve),
)
const fakePort = (fake.address() as AddressInfo).port

const app = createApp()
const server = app.listen(0, '127.0.0.1')
await new Promise<void>((resolve) =>
  server.once('listening', resolve),
)
const appPort = (server.address() as AddressInfo).port
const proxyBase = `http://127.0.0.1:${appPort}`

const config = {
  baseUrl: `http://127.0.0.1:${fakePort}/v1`,
  apiKey: 'test-key',
  model: 'test-model',
}

function post(path: string, body: unknown) {
  return fetch(`${proxyBase}${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
}

const testResponse = await post('/api/ai/test', config)
const testData = (await testResponse.json()) as {
  ok?: boolean
  modelAvailable?: boolean
  models?: string[]
}
check(testResponse.status === 200, `test status ${testResponse.status}`)
check(testData.ok === true, 'test connection not ok')
check(testData.modelAvailable === true, 'model not detected')
check(
  (testData.models ?? []).includes('test-model'),
  'models list missing test-model',
)

const badKeyResponse = await post('/api/ai/test', {
  ...config,
  apiKey: 'wrong-key',
})
check(
  badKeyResponse.status === 401,
  `bad key expected 401, got ${badKeyResponse.status}`,
)

const missingConfig = await post('/api/ai/pose', {
  config: {},
  description: '坐下',
})
check(
  missingConfig.status === 400,
  `missing config expected 400, got ${missingConfig.status}`,
)

const poseResponse = await post('/api/ai/pose', {
  config,
  description: '他坐在地上，双手抱膝，头低着',
})
const poseData = (await poseResponse.json()) as {
  ok?: boolean
  pose?: {
    root?: { position?: number[] }
    bones: Record<string, number[]>
    gesture?: string
    fingers?: {
      LeftHand?: string
      RightHand?: string
    }
  }
}
check(poseResponse.status === 200, `pose status ${poseResponse.status}`)
check(poseData.ok === true, 'pose not ok')
check(
  poseData.pose?.bones['mixamorig:LeftArm']?.[2] === -40,
  'LeftUpperArm alias not mapped',
)
check(
  poseData.pose?.bones['mixamorig:Spine']?.[0] === 180,
  'angle not clamped to 180',
)
check(
  poseData.pose?.bones.NotABone === undefined,
  'unknown bone kept',
)
check(
  poseData.pose?.bones.Broken === undefined,
  'malformed bone field not ignored',
)
check(
  poseData.pose?.fingers?.LeftHand === 'fist',
  'left hand gesture not normalized',
)
check(
  poseData.pose?.fingers?.RightHand === 'open',
  'right hand gesture not normalized',
)
check(
  poseData.pose?.gesture === 'open',
  'global gesture not normalized',
)
check(jsonModeRequests >= 1, 'JSON mode not requested')
check(
  poseData.pose?.root?.position?.[1] === -0.35,
  'root position lost',
)
check(poseData.pose?.gesture === 'open', 'gesture lost')

chatMode = 'invalid'
const retryResponse = await post('/api/ai/pose', {
  config,
  description: '哭',
})
check(
  retryResponse.status === 422,
  `invalid json expected 422, got ${retryResponse.status}`,
)

rejectJsonMode = true
chatMode = 'valid'
const fallbackResponse = await post('/api/ai/pose', {
  config,
  description: '坐下',
})
check(
  fallbackResponse.status === 200,
  `json-mode fallback expected 200, got ${fallbackResponse.status}`,
)
check(
  jsonModeRequests >= 4,
  `expected JSON mode retry, got ${jsonModeRequests}`,
)

rejectJsonMode = false
chatMode = 'html'
const htmlResponse = await post('/api/ai/pose', {
  config,
  description: '躺下',
})
check(
  htmlResponse.status === 502,
  `html upstream expected 502, got ${htmlResponse.status}`,
)

check(
  normalizeGesture('relaxed') === 'open',
  'relaxed gesture alias missing',
)
check(
  normalizeGesture('握拳') === 'fist',
  'Chinese gesture alias missing',
)

chatMode = 'gesture'
const gestureResponse = await post('/api/ai/pose', {
  config,
  description: '握拳',
})
const gestureData = (await gestureResponse.json()) as {
  ok?: boolean
  pose?: {
    gesture?: string
    bones?: Record<string, unknown>
  }
}
check(
  gestureResponse.status === 200,
  `gesture-only pose expected 200, got ${gestureResponse.status}`,
)
check(
  gestureData.pose?.gesture === 'open',
  'gesture-only pose lost gesture',
)
check(
  Object.keys(gestureData.pose?.bones ?? {}).length === 0,
  'gesture-only pose should allow empty bones',
)

chatMode = 'valid'
rejectJsonMode = true
const deadlineStart = Date.now()
const deadlineContent = await chatCompletion(
  config,
  [{ role: 'user', content: 'test' }],
  { deadline: Date.now() + 300, jsonMode: true },
)
const deadlineElapsed = Date.now() - deadlineStart
check(
  deadlineContent.includes('mixamorig'),
  'deadline fallback did not return content',
)
check(
  deadlineElapsed < 500,
  `JSON fallback exceeded deadline: ${deadlineElapsed}ms`,
)
rejectJsonMode = false

server.closeAllConnections()
await new Promise<void>((resolve) => server.close(() => resolve()))
fake.closeAllConnections()
await new Promise<void>((resolve) => fake.close(() => resolve()))

const exitCode = failures.length === 0 ? 0 : 1
console.log(
  failures.length === 0
    ? 'OK: test connection, 401, 400, alias/clamp/unknown, retry 422'
    : `FAILED:\n${failures.join('\n')}`,
)
setTimeout(() => process.exit(exitCode), 100)

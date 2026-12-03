import express from 'express'
import type { ErrorRequestHandler } from 'express'

const app = express()
const port = Number(process.env.PORT ?? 8787)

app.use(express.json({ limit: '1mb' }))

app.get('/api/health', (_req, res) => {
  res.json({ ok: true })
})

app.use('/api', (_req, res) => {
  res.status(404).json({ ok: false, error: 'Not found' })
})

const errorHandler: ErrorRequestHandler = (error, _req, res, _next) => {
  console.error('[server] request error', error)
  if (res.headersSent) {
    return
  }
  res.status(400).json({ ok: false, error: 'Invalid request' })
}

app.use(errorHandler)

const server = app.listen(port, '127.0.0.1', () => {
  console.log(`[server] listening on http://127.0.0.1:${port}`)
})

server.on('error', (error) => {
  console.error('[server] failed to start', error)
  process.exitCode = 1
})

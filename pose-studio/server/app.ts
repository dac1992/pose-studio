import express from 'express'
import type { ErrorRequestHandler } from 'express'
import { aiRouter } from './routes/ai'

export function createApp() {
  const app = express()

  app.use(express.json({ limit: '1mb' }))

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true })
  })

  app.use('/api/ai', aiRouter)

  app.use('/api', (_req, res) => {
    res.status(404).json({ ok: false, error: 'Not found' })
  })

  const errorHandler: ErrorRequestHandler = (
    error,
    req,
    res,
    _next,
  ) => {
    const name =
      error instanceof Error ? error.name : 'UnknownError'
    const message =
      error instanceof Error ? error.message : 'Unknown error'
    console.error(
      `[server] request error ${req.method} ${req.path} ${name}: ${message}`,
    )
    if (res.headersSent) {
      return
    }
    res.status(400).json({ ok: false, error: 'Invalid request' })
  }

  app.use(errorHandler)

  return app
}

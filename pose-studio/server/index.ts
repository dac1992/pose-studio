import { createApp } from './app'

const port = Number(process.env.PORT ?? 8787)
const app = createApp()

const server = app.listen(port, '127.0.0.1', () => {
  console.log(`[server] listening on http://127.0.0.1:${port}`)
})

server.on('error', (error) => {
  console.error('[server] failed to start', error)
  process.exitCode = 1
})

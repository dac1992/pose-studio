import { execSync } from 'node:child_process'

const PORTS = [5173, 8787]
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

function findListeningPidsWindows() {
  const output = execSync('netstat -ano', { encoding: 'utf8' })
  const pids = new Set()

  for (const line of output.split(/\r?\n/)) {
    if (!/LISTENING/i.test(line)) {
      continue
    }
    for (const port of PORTS) {
      if (!new RegExp(`[:.]${port}\\s`).test(line)) {
        continue
      }
      const parts = line.trim().split(/\s+/)
      const pid = parts[parts.length - 1]
      if (/^\d+$/.test(pid) && pid !== '0') {
        pids.add(pid)
      }
    }
  }

  return [...pids]
}

function findListeningPidsPosix() {
  const pids = new Set()
  for (const port of PORTS) {
    try {
      const output = execSync(`lsof -ti:${port}`, { encoding: 'utf8' })
      for (const pid of output.split(/\s+/)) {
        if (/^\d+$/.test(pid)) {
          pids.add(pid)
        }
      }
    } catch {
      // No listener on this port.
    }
  }
  return [...pids]
}

function processCommandLine(pid) {
  try {
    return execSync(
      `powershell -NoProfile -Command "(Get-CimInstance Win32_Process -Filter 'ProcessId=${pid}').CommandLine"`,
      { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] },
    ).trim()
  } catch {
    return ''
  }
}

async function freePorts() {
  const isWindows = process.platform === 'win32'
  const pids = isWindows
    ? findListeningPidsWindows()
    : findListeningPidsPosix()

  if (pids.length === 0) {
    return
  }

  for (const pid of pids) {
    if (isWindows) {
      const commandLine = processCommandLine(pid)
      console.log(
        `[dev] 释放端口：PID ${pid}${commandLine ? ` (${commandLine.slice(0, 100)})` : ''}`,
      )
      try {
        execSync(`taskkill /PID ${pid} /T /F`, { stdio: 'ignore' })
      } catch {
        // The process may already be gone.
      }
    } else {
      console.log(`[dev] 释放端口：PID ${pid}`)
      try {
        execSync(`kill -9 ${pid}`, { stdio: 'ignore' })
      } catch {
        // The process may already be gone.
      }
    }
  }

  await sleep(700)

  const remaining = isWindows
    ? findListeningPidsWindows()
    : findListeningPidsPosix()

  if (remaining.length > 0) {
    console.error(
      `[dev] 端口仍被占用：${remaining.join(', ')}。请手动结束这些进程后重试。`,
    )
    process.exit(1)
  }
}

await freePorts()

#!/usr/bin/env node
/**
 * Dev launcher: builds electron main/preload, starts Vite, then opens Electron.
 */
import { spawn } from 'node:child_process'
import electronPath from 'electron'
import waitOn from 'wait-on'

const npm = process.platform === 'win32' ? 'npm.cmd' : 'npm'
const DEV_URL = 'http://127.0.0.1:5173'

function run(cmd, args, opts = {}) {
  return spawn(cmd, args, {
    stdio: 'inherit',
    env: process.env,
    ...opts,
  })
}

async function buildElectron() {
  await new Promise((resolve, reject) => {
    const p = run(npm, ['run', 'build:electron'], { stdio: 'inherit' })
    p.on('exit', (code) => (code === 0 ? resolve() : reject(new Error(`electron build failed: ${code}`))))
  })
}

async function main() {
  await buildElectron()

  const vite = run(npm, ['run', 'dev:renderer'])

  await waitOn({ resources: [DEV_URL], timeout: 60000 })

  const env = { ...process.env, VITE_DEV_SERVER_URL: DEV_URL }
  delete env.ELECTRON_RUN_AS_NODE

  const electron = run(electronPath, ['.'], { env })

  const shutdown = () => {
    electron.kill()
    vite.kill()
    process.exit(0)
  }

  process.on('SIGINT', shutdown)
  process.on('SIGTERM', shutdown)

  electron.on('exit', () => {
    vite.kill()
    process.exit(0)
  })
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})

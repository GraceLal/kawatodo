#!/usr/bin/env node
/**
 * Download the default Whisper ggml model for Kawatodo.
 *
 * Prerequisites (macOS / Apple Silicon):
 *   xcode-select --install
 *   brew install whisper-cpp ffmpeg
 *
 * Usage:
 *   npm run setup:whisper
 */
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { spawnSync } from 'node:child_process'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const root = path.resolve(__dirname, '..')
const modelsDir = path.join(root, 'models')

/** Default: small-ish English model — good speed/accuracy on Apple Silicon. */
const MODEL = {
  name: 'ggml-base.en.bin',
  url: 'https://huggingface.co/ggerganov/whisper.cpp/resolve/main/ggml-base.en.bin',
}

function which(cmd) {
  const r = spawnSync('which', [cmd], { encoding: 'utf8' })
  return r.status === 0 ? r.stdout.trim() : null
}

async function download(url, dest) {
  console.log(`↓ downloading ${path.basename(dest)} …`)
  const res = await fetch(url)
  if (!res.ok) throw new Error(`Download failed (${res.status}): ${url}`)
  const buf = Buffer.from(await res.arrayBuffer())
  fs.writeFileSync(dest, buf)
  console.log(`✓ saved ${dest} (${(buf.length / 1024 / 1024).toFixed(1)} MB)`)
}

async function main() {
  fs.mkdirSync(modelsDir, { recursive: true })

  const whisperCli = which('whisper-cli')
  if (!whisperCli) {
    console.warn(`
⚠  whisper-cli not found on PATH.
   Install with Homebrew (Metal-accelerated on Apple Silicon):

     brew install whisper-cpp

`)
  } else {
    console.log(`✓ found whisper-cli at ${whisperCli}`)
  }

  const ffmpeg = which('ffmpeg')
  if (!ffmpeg) {
    console.warn(`
⚠  ffmpeg not found (optional — Kawatodo encodes WAV in-app).
   Install with:

     brew install ffmpeg

`)
  } else {
    console.log(`✓ found ffmpeg at ${ffmpeg}`)
  }

  const dest = path.join(modelsDir, MODEL.name)
  if (fs.existsSync(dest) && fs.statSync(dest).size > 1_000_000) {
    console.log(`✓ model already present: ${dest}`)
  } else {
    await download(MODEL.url, dest)
  }

  // Soft-link into userData-friendly relative path note
  console.log(`
Done ♡

Model: ${dest}
Whisper CLI: ${whisperCli || '(install brew whisper-cpp)'}

Next:
  npm run dev
`)
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})

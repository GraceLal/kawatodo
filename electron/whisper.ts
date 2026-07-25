/**
 * Local whisper.cpp transcription via Homebrew `whisper-cli` (+ ffmpeg when needed).
 * Metal GPU is enabled by default on Apple Silicon.
 */
import { spawn } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { app } from 'electron'

const MODEL_NAME = 'ggml-base.en.bin'

function candidateModelPaths(): string[] {
  const roots = [
    path.join(process.resourcesPath, 'models'),
    path.join(app.getAppPath(), 'models'),
    path.join(app.getPath('userData'), 'models'),
    path.join(app.getAppPath(), '..', 'models'),
    path.resolve(__dirname, '..', 'models'),
  ]
  return roots.map((dir) => path.join(dir, MODEL_NAME))
}

export function resolveModelPath(): string | null {
  for (const p of candidateModelPaths()) {
    if (fs.existsSync(p)) return p
  }
  return null
}

export function resolveWhisperCli(): string | null {
  const env = process.env.KAWATODO_WHISPER_CLI || process.env.BUN_BUN_WHISPER_CLI
  if (env && fs.existsSync(env)) return env

  const bundled = path.join(process.resourcesPath, 'bin', 'whisper-cli')
  if (fs.existsSync(bundled)) return bundled

  for (const p of ['/opt/homebrew/bin/whisper-cli', '/usr/local/bin/whisper-cli']) {
    if (fs.existsSync(p)) return p
  }
  return null
}

function resolveFfmpeg(): string | null {
  const env = process.env.KAWATODO_FFMPEG || process.env.FFMPEG_PATH
  if (env && fs.existsSync(env)) return env
  for (const p of ['/opt/homebrew/bin/ffmpeg', '/usr/local/bin/ffmpeg']) {
    if (fs.existsSync(p)) return p
  }
  return null
}

function parseTranscript(stdout: string): string {
  return stdout
    .split('\n')
    .map((line) =>
      line
        .replace(/^\[[^\]]*\]\s*/g, '')
        .replace(/\[BLANK_AUDIO\]/gi, '')
        .replace(/\[Music\]/gi, '')
        .trim(),
    )
    .filter((line) => line.length > 0)
    .join(' ')
    .trim()
}

function extForMime(mimeType: string): string {
  if (mimeType.includes('wav')) return 'wav'
  if (mimeType.includes('mp4') || mimeType.includes('m4a') || mimeType.includes('aac'))
    return 'mp4'
  if (mimeType.includes('ogg')) return 'ogg'
  return 'webm'
}

export type TranscribeResult =
  | { ok: true; text: string }
  | { ok: false; error: string }

/**
 * Accept recorded audio bytes (wav/webm/mp4), convert to 16 kHz mono WAV if needed,
 * run whisper-cli, clean up temps.
 */
export async function transcribeAudio(
  audioBytes: Buffer,
  mimeType = 'audio/webm',
): Promise<TranscribeResult> {
  const cli = resolveWhisperCli()
  if (!cli) {
    return {
      ok: false,
      error:
        'whisper-cli not found. Run: brew install whisper-cpp && npm run setup:whisper',
    }
  }

  const model = resolveModelPath()
  if (!model) {
    return {
      ok: false,
      error: `Model missing (${MODEL_NAME}). Run: npm run setup:whisper`,
    }
  }

  const tmpDir = await fs.promises.mkdtemp(path.join(os.tmpdir(), 'kawatodo-'))
  const ext = extForMime(mimeType)
  const inputPath = path.join(tmpDir, `utterance.${ext}`)
  const wavPath = path.join(tmpDir, 'utterance.wav')

  try {
    await fs.promises.writeFile(inputPath, audioBytes)

    let whisperInput = inputPath
    if (ext !== 'wav') {
      const ffmpeg = resolveFfmpeg()
      if (!ffmpeg) {
        return {
          ok: false,
          error: 'ffmpeg not found (needed to convert mic audio). Run: brew install ffmpeg',
        }
      }
      const conv = await runProcess(ffmpeg, [
        '-y',
        '-i',
        inputPath,
        '-ar',
        '16000',
        '-ac',
        '1',
        '-c:a',
        'pcm_s16le',
        wavPath,
      ])
      if (conv.code !== 0) {
        console.error('[ffmpeg] failed', conv.stderr)
        return {
          ok: false,
          error: conv.stderr.trim() || 'ffmpeg could not convert the recording',
        }
      }
      whisperInput = wavPath
    }

    const args = ['-m', model, '-f', whisperInput, '-l', 'en', '-nt', '-np']
    const { stdout, stderr, code } = await runProcess(cli, args)
    if (code !== 0) {
      console.error('[whisper] failed', code, stderr)
      return {
        ok: false,
        error: stderr.trim() || `whisper-cli exited with code ${code}`,
      }
    }

    return { ok: true, text: parseTranscript(stdout) }
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err)
    console.error('[whisper] error', message)
    return { ok: false, error: message }
  } finally {
    try {
      await fs.promises.rm(tmpDir, { recursive: true, force: true })
    } catch {
      // ignore
    }
  }
}

/** @deprecated use transcribeAudio */
export async function transcribeWav(wavBytes: Buffer): Promise<TranscribeResult> {
  return transcribeAudio(wavBytes, 'audio/wav')
}

function runProcess(
  cmd: string,
  args: string[],
): Promise<{ stdout: string; stderr: string; code: number | null }> {
  return new Promise((resolve) => {
    const child = spawn(cmd, args, {
      env: {
        ...process.env,
        // GUI-launched apps often lack Homebrew on PATH
        PATH: `/opt/homebrew/bin:/usr/local/bin:${process.env.PATH || ''}`,
      },
    })
    let stdout = ''
    let stderr = ''
    child.stdout.on('data', (d) => {
      stdout += d.toString()
    })
    child.stderr.on('data', (d) => {
      stderr += d.toString()
    })
    child.on('close', (code) => resolve({ stdout, stderr, code }))
    child.on('error', (err) =>
      resolve({ stdout, stderr: err.message, code: 1 }),
    )
  })
}

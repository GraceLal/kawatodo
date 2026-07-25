/**
 * Kawatodo — Electron main process
 * Desktop-widget window: frameless, transparent, accessory app, sits behind other windows.
 * Menu-bar tray for Quit / Show-Hide / Start-at-login (no Dock icon).
 */
import {
  app,
  BrowserWindow,
  globalShortcut,
  ipcMain,
  Menu,
  nativeImage,
  screen,
  session,
  Tray,
} from 'electron'
import fs from 'fs'
import path from 'path'
import {
  applyDailyReset,
  forceDailyRollover,
  loadStore,
  msUntilNextLocalMidnight,
  readStoreFile,
  saveStore,
  type KawatodoStore,
} from './store'
import { transcribeAudio } from './whisper'

process.env.DIST = path.join(__dirname, '../dist')

let mainWindow: BrowserWindow | null = null
let tray: Tray | null = null
/** True only when quitting from tray — otherwise closing hides the widget. */
let isQuitting = false
let midnightTimer: ReturnType<typeof setTimeout> | null = null

/** Widget width — height grows with content via IPC resize. */
const WIDGET_WIDTH = 380
const MIN_HEIGHT = 280
const MAX_HEIGHT = 900

function preloadPath(): string {
  return path.join(__dirname, 'preload.cjs')
}

function trayIconPath(): string {
  const candidates = [
    path.join(process.resourcesPath, 'trayTemplate.png'),
    path.join(__dirname, '../build/trayTemplate.png'),
    path.join(app.getAppPath(), 'build/trayTemplate.png'),
  ]
  for (const p of candidates) {
    if (fs.existsSync(p)) return p
  }
  return candidates[1]!
}

/** Auto-allow mic/media so getUserMedia works in the widget. */
function setupMicPermissions() {
  session.defaultSession.setPermissionRequestHandler((_wc, permission, callback) => {
    const allowed = permission === 'media' || permission === 'mediaKeySystem'
    callback(allowed)
  })

  session.defaultSession.setPermissionCheckHandler((_wc, permission) => {
    return permission === 'media' || permission === 'mediaKeySystem'
  })
}

function applyLoginItem(openAtLogin: boolean) {
  app.setLoginItemSettings({
    openAtLogin,
    openAsHidden: true,
  })
}

function syncLoginFromStore() {
  const store = loadStore()
  applyLoginItem(!!store.openAtLogin)
}

function setOpenAtLogin(enabled: boolean) {
  const store = loadStore()
  store.openAtLogin = enabled
  saveStore(store)
  applyLoginItem(enabled)
  rebuildTrayMenu()
}

function showWidget() {
  if (!mainWindow || mainWindow.isDestroyed()) {
    createWindow()
    return
  }
  mainWindow.show()
  mainWindow.focus()
}

function hideWidget() {
  if (mainWindow && !mainWindow.isDestroyed()) {
    mainWindow.hide()
  }
}

function toggleWidget() {
  if (!mainWindow || mainWindow.isDestroyed()) {
    createWindow()
    return
  }
  if (mainWindow.isVisible()) hideWidget()
  else showWidget()
}

function quitApp() {
  isQuitting = true
  clearMidnightTimer()
  globalShortcut.unregisterAll()
  tray?.destroy()
  tray = null
  app.quit()
}

function broadcastStore(store: KawatodoStore) {
  if (mainWindow && !mainWindow.isDestroyed()) {
    mainWindow.webContents.send('store:changed', store)
  }
}

/**
 * Shared rollover used by midnight timer, launch check, and "Simulate next day".
 * `force` runs even when store.date is already today (test reset).
 */
function performDayRollover(force = false): KawatodoStore {
  const current = readStoreFile()
  const rolled = force
    ? forceDailyRollover(current)
    : applyDailyReset(current)

  const changed =
    force ||
    rolled.date !== current.date ||
    rolled.completedToday !== current.completedToday ||
    rolled.totalAddedToday !== current.totalAddedToday ||
    rolled.tasks.length !== current.tasks.length ||
    (rolled.completedTasksToday?.length ?? 0) !==
      (current.completedTasksToday?.length ?? 0)

  saveStore(rolled)
  if (changed) {
    broadcastStore(rolled)
    rebuildTrayMenu()
  }
  return rolled
}

function clearMidnightTimer() {
  if (midnightTimer != null) {
    clearTimeout(midnightTimer)
    midnightTimer = null
  }
}

/** Fire at next local midnight, reset, then reschedule. */
function scheduleMidnightReset() {
  clearMidnightTimer()
  const delay = msUntilNextLocalMidnight()
  midnightTimer = setTimeout(() => {
    performDayRollover(false)
    scheduleMidnightReset()
  }, delay)
}

function rebuildTrayMenu() {
  if (!tray) return
  const store = loadStore()
  const openAtLogin = !!store.openAtLogin
  const visible = !!(mainWindow && !mainWindow.isDestroyed() && mainWindow.isVisible())

  const menu = Menu.buildFromTemplate([
    {
      label: visible ? 'Hide Kawatodo' : 'Show Kawatodo',
      click: () => toggleWidget(),
    },
    { type: 'separator' },
    {
      label: 'Simulate next day (test reset)',
      click: () => {
        performDayRollover(true)
        showWidget()
      },
    },
    { type: 'separator' },
    {
      label: 'Start at login',
      type: 'checkbox',
      checked: openAtLogin,
      click: (item) => setOpenAtLogin(item.checked),
    },
    { type: 'separator' },
    {
      label: 'Quit Kawatodo',
      click: () => quitApp(),
    },
  ])
  tray.setContextMenu(menu)
}

function createTray() {
  const iconPath = trayIconPath()
  let image = nativeImage.createFromPath(iconPath)
  if (image.isEmpty()) {
    // Fallback 16×16 purple square so tray still appears
    image = nativeImage.createEmpty()
  }
  if (process.platform === 'darwin') {
    image.setTemplateImage(true)
  }
  image = image.resize({ width: 18, height: 18 })

  tray = new Tray(image)
  tray.setToolTip('Kawatodo')
  tray.on('click', () => toggleWidget())
  rebuildTrayMenu()
}

function createWindow() {
  const display = screen.getPrimaryDisplay()
  const { width: screenW, height: screenH } = display.workAreaSize

  mainWindow = new BrowserWindow({
    title: 'Kawatodo',
    width: WIDGET_WIDTH,
    height: MIN_HEIGHT,
    x: Math.round(screenW - WIDGET_WIDTH - 40),
    y: Math.round(screenH * 0.12),
    frame: false,
    transparent: true,
    hasShadow: true,
    resizable: false,
    maximizable: false,
    fullscreenable: false,
    skipTaskbar: true,
    alwaysOnTop: false,
    focusable: true,
    show: false,
    backgroundColor: '#00000000',
    webPreferences: {
      preload: preloadPath(),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false,
    },
  })

  if (process.platform === 'darwin') {
    mainWindow.setAlwaysOnTop(false)
    mainWindow.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: false })
  }

  mainWindow.once('ready-to-show', () => {
    mainWindow?.showInactive()
    rebuildTrayMenu()
  })

  if (process.env.VITE_DEV_SERVER_URL) {
    mainWindow.loadURL(process.env.VITE_DEV_SERVER_URL)
  } else {
    mainWindow.loadFile(path.join(process.env.DIST!, 'index.html'))
  }

  // Title-bar X / close → hide to tray (don't quit)
  mainWindow.on('close', (event) => {
    if (!isQuitting) {
      event.preventDefault()
      hideWidget()
      rebuildTrayMenu()
    }
  })

  mainWindow.on('closed', () => {
    mainWindow = null
  })
}

ipcMain.handle('store:get', (): KawatodoStore => loadStore())

ipcMain.handle('store:set', (_event, data: KawatodoStore) => {
  const prev = readStoreFile()
  // Guard against stale renderer writes after a midnight rollover
  const incoming = applyDailyReset({
    ...data,
    completedTasksToday: data.completedTasksToday ?? [],
  })
  // If disk is already on a newer day than incoming claimed, keep disk day state
  const prevRolled = applyDailyReset(prev)
  if (prevRolled.date > incoming.date) {
    return false
  }
  saveStore(incoming)
  if (prev.openAtLogin !== incoming.openAtLogin) {
    applyLoginItem(!!incoming.openAtLogin)
    rebuildTrayMenu()
  }
  return true
})

ipcMain.handle('store:simulate-day', (): KawatodoStore => {
  return performDayRollover(true)
})

/** Local whisper.cpp transcription — receives audio bytes + mime type. */
ipcMain.handle(
  'whisper:transcribe',
  async (_event, audioBytes: ArrayBuffer | Uint8Array, mimeType = 'audio/webm') => {
    const buf = Buffer.from(
      audioBytes instanceof ArrayBuffer ? new Uint8Array(audioBytes) : audioBytes,
    )
    return transcribeAudio(buf, typeof mimeType === 'string' ? mimeType : 'audio/webm')
  },
)

ipcMain.on('window:close', () => {
  // Pixel X — hide, don't quit (tray Quit is the real exit)
  hideWidget()
  rebuildTrayMenu()
})

ipcMain.on('window:resize', (_event, height: number) => {
  if (!mainWindow || mainWindow.isDestroyed()) return
  const h = Math.min(MAX_HEIGHT, Math.max(MIN_HEIGHT, Math.round(height)))
  const [w] = mainWindow.getSize()
  const [x, y] = mainWindow.getPosition()
  mainWindow.setBounds({ x, y, width: w, height: h }, false)
})

app.whenReady().then(() => {
  setupMicPermissions()
  // Cover "closed over midnight" — reset before UI loads
  performDayRollover(false)
  syncLoginFromStore()

  if (process.platform === 'darwin' && app.dock) {
    app.dock.hide()
  }

  createTray()
  createWindow()
  scheduleMidnightReset()

  // Same test reset as the tray item
  globalShortcut.register('CommandOrControl+Shift+D', () => {
    performDayRollover(true)
    showWidget()
  })

  app.on('activate', () => {
    // Also re-check date when re-shown
    performDayRollover(false)
    showWidget()
  })
})

// Keep running in the menu bar when the widget is hidden
app.on('window-all-closed', () => {
  // no-op — tray keeps the process alive until Quit
})

app.on('before-quit', () => {
  isQuitting = true
  clearMidnightTimer()
  globalShortcut.unregisterAll()
})

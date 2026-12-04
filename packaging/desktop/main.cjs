const { join } = require('node:path')
const { app, BrowserWindow, session, shell } = require('electron')
const { createSiteServer } = require('./server.cjs')

const LIVE = 'https://patchamama.github.io/radio-tv-streaming/'
// A fixed port keeps the same origin, and with it favorites and settings, between starts.
const PORT = 47615

if (!app.requestSingleInstanceLock()) app.quit()

let window
let origin

const listen = (server, port) =>
  new Promise((done, fail) => {
    server.once('error', fail)
    server.listen(port, '127.0.0.1', () => done(server.address().port))
  })

const external = (url) => {
  if (url.startsWith('https://')) void shell.openExternal(url)
}

function open() {
  window = new BrowserWindow({
    width: 1280,
    height: 820,
    autoHideMenuBar: true,
    webPreferences: { contextIsolation: true, nodeIntegration: false, sandbox: true },
  })
  window.webContents.setWindowOpenHandler(({ url }) => {
    external(url)
    return { action: 'deny' }
  })
  window.webContents.on('will-navigate', (event, url) => {
    const target = new URL(url)
    // Spotify signs in on its own pages and comes back.
    if (target.origin === origin || target.origin === 'https://accounts.spotify.com') return
    event.preventDefault()
    external(url)
  })
  void window.loadURL(`${origin}/`)
}

app.whenReady().then(async () => {
  const server = createSiteServer({ root: join(__dirname, 'site'), live: LIVE })
  const port = await listen(server, PORT).catch(() => listen(server, 0))
  origin = `http://127.0.0.1:${port}`
  // Only the app itself may use the microphone (transcription), full screen or the clipboard.
  const allowed = ['media', 'fullscreen', 'clipboard-sanitized-write']
  session.defaultSession.setPermissionRequestHandler((contents, permission, grant) => grant(contents.getURL().startsWith(origin) && allowed.includes(permission)))
  open()
  app.on('activate', () => BrowserWindow.getAllWindows().length === 0 && open())
})

app.on('second-instance', () => window?.focus())
app.on('window-all-closed', () => process.platform !== 'darwin' && app.quit())

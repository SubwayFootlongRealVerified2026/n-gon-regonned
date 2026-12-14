// Opens n-gon in its own desktop window.
// It serves the game's files from a tiny local server (the same way it works in your browser),
// so everything behaves exactly like localhost:8080 did. Put this file next to index.html.

const { app, BrowserWindow, Menu } = require('electron')
const http = require('http')
const fs = require('fs')
const path = require('path')

// find the folder that holds index.html: here, or inside one subfolder (the double n-gon-master from unzipping)
function findGameRoot() {
    if (fs.existsSync(path.join(__dirname, 'index.html'))) return __dirname
    try {
        for (const e of fs.readdirSync(__dirname, { withFileTypes: true })) {
            if (!e.isDirectory() || e.name === 'node_modules' || e.name === 'dist') continue
            if (fs.existsSync(path.join(__dirname, e.name, 'index.html'))) return path.join(__dirname, e.name)
        }
    } catch (err) { }
    return __dirname
}
const ROOT = findGameRoot()
const BASE_PORT = 38642 // a fixed port keeps your saved settings between launches

const TYPES = {
    '.html': 'text/html; charset=utf-8',
    '.js': 'text/javascript; charset=utf-8',
    '.css': 'text/css; charset=utf-8',
    '.json': 'application/json; charset=utf-8',
    '.txt': 'text/plain; charset=utf-8',
    '.png': 'image/png',
    '.jpg': 'image/jpeg',
    '.jpeg': 'image/jpeg',
    '.gif': 'image/gif',
    '.svg': 'image/svg+xml',
    '.ico': 'image/x-icon',
    '.mp3': 'audio/mpeg',
    '.wav': 'audio/wav',
    '.ogg': 'audio/ogg',
    '.woff': 'font/woff',
    '.woff2': 'font/woff2',
    '.wasm': 'application/wasm'
}

function startServer(port, onReady) {
    const server = http.createServer((req, res) => {
        let urlPath
        try {
            urlPath = decodeURIComponent(req.url.split('?')[0])
        } catch (e) {
            res.writeHead(400)
            return res.end('Bad request')
        }
        if (urlPath.endsWith('/')) urlPath += 'index.html'
        const filePath = path.normalize(path.join(ROOT, urlPath))
        if (filePath !== ROOT && !filePath.startsWith(ROOT + path.sep)) { // never serve anything outside the game folder
            res.writeHead(403)
            return res.end('Forbidden')
        }
        fs.readFile(filePath, (err, data) => {
            if (err) {
                res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' })
                return res.end(`Not found\n\nlooking for: ${filePath}\ngame folder: ${ROOT}\nmain.js is in: ${__dirname}\nerror: ${err.code}`)
            }
            res.writeHead(200, { 'Content-Type': TYPES[path.extname(filePath).toLowerCase()] || 'application/octet-stream' })
            res.end(data)
        })
    })
    server.on('error', (e) => {
        if (e.code === 'EADDRINUSE' && port < BASE_PORT + 20) startServer(port + 1, onReady) // port busy, try the next one
        else throw e
    })
    server.listen(port, '127.0.0.1', () => onReady(port))
}

function createWindow(port) {
    const win = new BrowserWindow({
        width: 1280,
        height: 800,
        backgroundColor: '#000000',
        autoHideMenuBar: true,
        title: 'N-Gon Re-Gonned'
    })
    win.on('page-title-updated', (e) => e.preventDefault()) // keep our window title instead of the page's
    win.loadURL(`http://127.0.0.1:${port}/`)
    win.webContents.on('before-input-event', (event, input) => {
        if (input.type !== 'keyDown') return
        if (input.key === 'F11') win.setFullScreen(!win.isFullScreen()) // F11 = fullscreen
        if (input.key === 'F12') win.webContents.toggleDevTools()       // F12 = developer console
    })
}

app.whenReady().then(() => {
    Menu.setApplicationMenu(null)
    startServer(BASE_PORT, createWindow)
})

app.on('window-all-closed', () => app.quit())

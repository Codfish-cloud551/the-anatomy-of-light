const http = require('http'), fs = require('fs'), path = require('path')

const types = {'.html':'text/html; charset=utf-8', '.js':'text/javascript; charset=utf-8', '.mjs':'text/javascript; charset=utf-8', '.css':'text/css; charset=utf-8', '.json':'application/json; charset=utf-8', '.csv':'text/csv; charset=utf-8', '.svg':'image/svg+xml', '.png':'image/png', '.jpg':'image/jpeg', '.jpeg':'image/jpeg', '.webp':'image/webp', '.mp4':'video/mp4', '.mp3':'audio/mpeg', '.woff2':'font/woff2', '.ttf':'font/ttf'}

function startServer(root, {port = 0, cache = 'no-store'} = {}) {
  root = path.resolve(root)
  const sockets = new Set()
  const server = http.createServer((req, res) => {
    try {
      const u = new URL(req.url, 'http://127.0.0.1')
      let rel = decodeURIComponent(u.pathname).replace(/^\/+/, '')
      if (rel === 'favicon.ico') { res.writeHead(204); res.end(); return }
      if (!rel) rel = 'index.html'
      if (rel.endsWith('/')) rel += 'index.html'
      const file = path.resolve(root, rel)
      if (file !== root && !file.startsWith(root + path.sep)) { res.writeHead(403); res.end(); return }
      if (!fs.existsSync(file) || !fs.statSync(file).isFile()) { res.writeHead(404); res.end('Not found'); return }
      const stat = fs.statSync(file), ext = path.extname(file).toLowerCase()
      res.setHeader('Content-Type', types[ext] || 'application/octet-stream')
      res.setHeader('X-Content-Type-Options', 'nosniff')
      res.setHeader('Accept-Ranges', 'bytes')
      res.setHeader('Last-Modified', stat.mtime.toUTCString())
      res.setHeader('Cache-Control', cache === 'aggressive' ? 'public, max-age=3600' : 'no-store')
      const range = req.headers.range && cache === 'no-store' ? /^bytes=(\d*)-(\d*)$/.exec(req.headers.range) : null
      if (range) {
        const start = range[1] ? Number(range[1]) : 0, end = range[2] ? Math.min(Number(range[2]), stat.size - 1) : stat.size - 1
        if (start >= stat.size || end < start) { res.writeHead(416); res.end(); return }
        res.writeHead(206, {'Content-Range':`bytes ${start}-${end}/${stat.size}`, 'Content-Length':end - start + 1})
        fs.createReadStream(file, {start, end}).pipe(res)
      } else {
        res.writeHead(200, {'Content-Length':stat.size})
        if (req.method === 'HEAD') res.end(); else fs.createReadStream(file).pipe(res)
      }
    } catch (e) { res.writeHead(500); res.end(String(e.message || e)) }
  })
  server.on('connection', socket => { sockets.add(socket); socket.on('close', () => sockets.delete(socket)) })
  return new Promise(resolve => {
    server.listen(port, '127.0.0.1', () => resolve({
      port: server.address().port,
      url: 'http://127.0.0.1:' + server.address().port,
      close: () => new Promise(done => { server.close(() => done()); for (const s of sockets) s.destroy() })
    }))
  })
}
module.exports = {startServer}

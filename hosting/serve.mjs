// A read-only origin for Tailscale Serve. Only the production game is addressable.
import { createServer } from 'node:http'
import { readFile, stat } from 'node:fs/promises'
import { gzipSync } from 'node:zlib'
import { extname } from 'node:path'
import { pathToFileURL } from 'node:url'

const types = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.png': 'image/png',
  '.woff2': 'font/woff2',
  '.txt': 'text/plain; charset=utf-8',
}
const routes = new Set([
  '/index.html',
  '/main.js',
  '/style.css',
  '/Rogueslop.html',
  '/three-LICENSE.txt',
])
const asset = /^\/assets\/(?:[a-z]+\.png|fonts\/[a-z0-9-]+(?:\.woff2|-LICENSE\.txt))$/
async function respond(root, req, res) {
  const path = req.url.split('?')[0] || '/'
  const file = path === '/' ? '/index.html' : path
  if (!['GET', 'HEAD'].includes(req.method) || !(routes.has(file) || asset.test(file))) {
    res.writeHead(404).end()
    return
  }
  try {
    const source = new URL('.' + file, root)
    const { size, mtimeMs } = await stat(source)
    const type = types[extname(file)]
    const compress = type.startsWith('text') && /\bgzip\b/.test(req.headers['accept-encoding'] || '')
    const tag = 'W/"' + size + '-' + mtimeMs + '"'
    res.setHeader('Cache-Control', 'private, no-cache')
    res.setHeader('X-Content-Type-Options', 'nosniff')
    res.setHeader('Vary', 'Accept-Encoding')
    res.setHeader('ETag', tag)
    if (req.headers['if-none-match'] === tag) return res.writeHead(304).end()
    const data = await readFile(source)
    const body = compress ? gzipSync(data, { level: 3 }) : data
    if (compress) res.setHeader('Content-Encoding', 'gzip')
    res.writeHead(200, { 'Content-Type': type, 'Content-Length': body.length })
    res.end(req.method === 'HEAD' ? undefined : body)
  } catch {
    res.writeHead(404).end()
  }
}

// Tests bind an ephemeral loopback port. Only the installed entry point owns 17383.
export function gameServer(root) {
  return createServer((req, res) => respond(root, req, res))
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  gameServer(new URL('./dist/', import.meta.url)).listen(17383, '127.0.0.1')
}

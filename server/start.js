import { createReadStream } from 'node:fs'
import { readFile, realpath, stat } from 'node:fs/promises'
import { createServer } from 'node:http'
import { isIP } from 'node:net'
import { extname, isAbsolute, resolve, sep } from 'node:path'
import { pipeline } from 'node:stream/promises'
import { fileURLToPath } from 'node:url'
import { createShopHandler } from './api.js'

const host = process.env.HOST || '127.0.0.1'
const port = Number(process.env.PORT || 8080)
const loopback = ['127.0.0.1', '::1', 'localhost'].includes(host)
const configuredOrigin = process.env.DNS_PUBLIC_ORIGIN || process.env.RENDER_EXTERNAL_URL
const storeDirectory = process.env.DNS_STORE_DIR
const trustProxy = process.env.DNS_TRUST_PROXY === '1'

if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error('PORT phải nằm trong khoảng 1–65535.')
if (!loopback && (!configuredOrigin || !storeDirectory || !isAbsolute(storeDirectory))) {
  throw new Error('Khi chạy công khai, đặt DNS_PUBLIC_ORIGIN (HTTPS) và DNS_STORE_DIR (đường dẫn tuyệt đối trên ổ đĩa lưu lâu dài).')
}

let publicOrigin
if (configuredOrigin) {
  const url = new URL(configuredOrigin)
  if (url.protocol !== 'https:' || url.username || url.password || url.pathname !== '/' || url.search || url.hash) {
    throw new Error('DNS_PUBLIC_ORIGIN phải là địa chỉ HTTPS gốc của cửa hàng.')
  }
  publicOrigin = url.origin
}

function clientAddress(request) {
  if (trustProxy) {
    // Read the address added by the last trusted proxy, ignoring client-supplied entries before it.
    const address = request.headers['x-forwarded-for']?.split(',').at(-1)?.trim()
    if (address && isIP(address)) return address
  }
  return request.socket.remoteAddress
}

const dist = await realpath(fileURLToPath(new URL('../dist/', import.meta.url))).catch(() => {
  throw new Error('Chưa có bản dựng. Chạy npm run build trước khi chạy npm start.')
})
const index = await readFile(resolve(dist, 'index.html'))
const { handleRequest, close } = createShopHandler({
  directory: resolve(storeDirectory || fileURLToPath(new URL('../.local-store/', import.meta.url))),
  publicOrigin,
  clientAddress,
})

const pages = new Set(['/', '/admin', '/trai-nghiem'])
const types = {
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.avif': 'image/avif',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
}

function plain(response, status, message, head = false) {
  response.writeHead(status, { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' })
  response.end(head ? undefined : message)
}

async function serveStatic(request, response, url) {
  const head = request.method === 'HEAD'
  if (!head && request.method !== 'GET') {
    response.setHeader('Allow', 'GET, HEAD')
    return plain(response, 405, 'Phương thức không được hỗ trợ.')
  }

  if (url.pathname === '/healthz') return plain(response, 200, 'OK', head)
  if (url.pathname === '/trai-nghiem/') {
    response.writeHead(308, { Location: '/trai-nghiem' + url.search })
    return response.end()
  }
  if (pages.has(url.pathname)) {
    const privatePage = url.pathname === '/admin' || url.searchParams.has('preview')
    const headers = {
      'Content-Type': 'text/html; charset=utf-8',
      'Content-Length': index.length,
      'Cache-Control': privatePage ? 'no-store' : 'no-cache',
    }
    if (privatePage) headers['X-Robots-Tag'] = 'noindex'
    response.writeHead(200, headers)
    return response.end(head ? undefined : index)
  }

  const path = decodeURIComponent(url.pathname)
  const segments = path.slice(1).split('/')
  const type = types[extname(path).toLowerCase()]
  if (!type || path.includes('\\') || path.includes(':') || path.includes('\0') ||
      segments.some((segment) => !segment || segment.startsWith('.') || /[. ]$/.test(segment))) {
    return plain(response, 404, 'Không tìm thấy nội dung.', head)
  }
  const file = await realpath(resolve(dist, ...segments)).catch((error) => {
    if (!['ENOENT', 'ENOTDIR'].includes(error.code)) throw error
  })
  if (!file?.startsWith(dist + sep)) return plain(response, 404, 'Không tìm thấy nội dung.', head)
  const info = await stat(file)
  if (!info.isFile()) return plain(response, 404, 'Không tìm thấy nội dung.', head)
  response.writeHead(200, {
    'Content-Type': type,
    'Content-Length': info.size,
    'Cache-Control': /^\/assets\/[^/]+-[\w-]{8}\.[a-z0-9]+$/i.test(path) ? 'public, max-age=31536000, immutable' : 'public, max-age=3600',
  })
  if (head) return response.end()
  await pipeline(createReadStream(file), response)
}

const server = createServer((request, response) => {
  response.setHeader('X-Content-Type-Options', 'nosniff')
  response.setHeader('X-Frame-Options', 'DENY')
  response.setHeader('Referrer-Policy', 'same-origin')
  if (publicOrigin) response.setHeader('Strict-Transport-Security', 'max-age=31536000')

  const fail = (error) => {
    if (response.destroyed) return
    if (response.headersSent) return response.destroy()
    if (error instanceof URIError || error.code === 'ERR_INVALID_URL') return plain(response, 400, 'Đường dẫn không hợp lệ.')
    console.error('Shop server:', error.message)
    plain(response, 500, 'Máy chủ gặp lỗi. Vui lòng thử lại.')
  }

  try {
    const url = new URL(request.url, 'http://localhost')
    handleRequest(request, response, () => serveStatic(request, response, url).catch(fail))
  } catch (error) {
    fail(error)
  }
})

server.once('close', close)
server.once('error', (error) => {
  close()
  console.error('Không thể khởi động cửa hàng:', error.message)
  process.exitCode = 1
})
function shutdown() {
  server.close()
}
process.once('SIGINT', shutdown)
process.once('SIGTERM', shutdown)
server.listen(port, host, () => console.log('Cửa hàng đang chạy tại ' + (publicOrigin || 'http://localhost:' + port)))

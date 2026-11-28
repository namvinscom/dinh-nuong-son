
import { resolve } from 'node:path'
import { openStore, ShopError } from './store.js'

const maxImageBytes = 5 * 1024 * 1024
const sessionName = 'dns_admin'

function json(response, status, body) {
  response.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' })
  response.end(JSON.stringify(body))
}

function invalid(status, message) {
  throw new ShopError(status, message)
}

async function readBytes(request, limit) {
  if (Number(request.headers['content-length']) > limit) invalid(413, 'Tệp hoặc nội dung gửi lên quá lớn.')
  const chunks = []
  let size = 0
  for await (const chunk of request) {
    size += chunk.length
    if (size > limit) invalid(413, 'Tệp hoặc nội dung gửi lên quá lớn.')
    chunks.push(chunk)
  }
  return Buffer.concat(chunks)
}

async function readJson(request) {
  if (request.headers['content-type']?.split(';')[0] !== 'application/json') invalid(415, 'Yêu cầu cần ở định dạng JSON.')
  const bytes = await readBytes(request, 64 * 1024)
  let result
  try {
    result = JSON.parse(bytes.toString('utf8'))
  } catch {
    invalid(400, 'Nội dung gửi lên không hợp lệ.')
  }
  if (!result || typeof result !== 'object' || Array.isArray(result)) invalid(400, 'Nội dung gửi lên không hợp lệ.')
  return result
}

function imageMime(bytes) {
  if (bytes.length < 16) return ''
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return 'image/jpeg'
  if (bytes.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))) return 'image/png'
  if (bytes.toString('ascii', 0, 4) === 'RIFF' && bytes.toString('ascii', 8, 12) === 'WEBP') return 'image/webp'
  return ''
}

function sessionToken(request) {
  return /(?:^|;\s*)dns_admin=([a-f0-9]{64})(?:;|$)/.exec(request.headers.cookie || '')?.[1]
}

function setSessionCookie(request, response, session, publicOrigin) {
  const secure = request.socket.encrypted || publicOrigin?.startsWith('https://') ? '; Secure' : ''
  response.setHeader('Set-Cookie', sessionName + '=' + session.token + '; Path=/; HttpOnly; SameSite=Strict; Max-Age=' + session.maxAge + secure)
}

function checkOrigin(request, publicOrigin) {
  if (request.headers['sec-fetch-site'] === 'cross-site') invalid(403, 'Yêu cầu từ trang khác bị từ chối.')
  const origin = request.headers.origin
  if (!origin) return
  const protocol = request.socket.encrypted ? 'https://' : 'http://'
  if (origin !== (publicOrigin || protocol + request.headers.host)) invalid(403, 'Yêu cầu từ trang khác bị từ chối.')
}

export function createShopHandler({
  directory = resolve(process.env.DNS_STORE_DIR || '.local-store'),
  publicOrigin,
  clientAddress = (request) => request.socket.remoteAddress,
} = {}) {
  const store = openStore(directory)
  const publicAttempts = new Map()
  let publicResetAt = 0
  let closed = false
  function close() {
    if (closed) return
    closed = true
    store.close()
  }

  function limitPublic(request, scope, limit, message) {
    if (Date.now() >= publicResetAt) {
      publicResetAt = Date.now() + 60000
      publicAttempts.clear()
    }
    const key = scope + ':' + (clientAddress(request) || '')
    const count = (publicAttempts.get(key) || 0) + 1
    if (count > limit) invalid(429, message)
    publicAttempts.set(key, count)
    return key
  }

  async function dispatch(request, response, pathname) {
    const method = request.method
    const token = sessionToken(request)
    const authorized = store.signedIn(token)
    if (method !== 'GET' && method !== 'HEAD') checkOrigin(request, publicOrigin)

    const media = /^\/media\/([0-9a-f-]{36})$/.exec(pathname)
    if (media && (method === 'GET' || method === 'HEAD')) {
      const asset = store.media(media[1], authorized)
      if (!asset) invalid(404, 'Không tìm thấy ảnh.')
      response.writeHead(200, {
        'Content-Type': asset.mime,
        'Content-Length': asset.bytes.length,
        'Cache-Control': 'private, no-store',
        'X-Content-Type-Options': 'nosniff',
        'Content-Security-Policy': "default-src 'none'; sandbox",
      })
      response.end(method === 'HEAD' ? undefined : asset.bytes)
      return
    }
    if (method === 'GET' && pathname === '/api/products') return json(response, 200, store.catalog())
    if (method === 'POST' && pathname === '/api/orders') return json(response, 201, store.submitOrder(await readJson(request)))
    if (method === 'POST' && pathname === '/api/orders/coupon') {
      limitPublic(request, 'coupon', 30, 'Bạn đã thử nhiều mã ưu đãi. Vui lòng thử lại sau một phút.')
      return json(response, 200, store.quoteCoupon(await readJson(request)))
    }
    if (method === 'POST' && pathname === '/api/orders/track') {
      limitPublic(request, 'tracking', 20, 'Bạn đã tra cứu nhiều lần. Vui lòng thử lại sau một phút.')
      return json(response, 200, store.trackOrders(await readJson(request)))
    }
    if (method === 'GET' && pathname === '/api/admin/session') {
      return json(response, 200, { authorized, needsSetup: store.needsSetup() })
    }
    if (method === 'POST' && ['/api/admin/login', '/api/admin/setup'].includes(pathname)) {
      const attemptKey = limitPublic(request, 'login', 10, 'Quá nhiều lần thử. Vui lòng chờ một phút.')
      const body = await readJson(request)
      const session = pathname.endsWith('/setup') ? store.setup(body.code, body.password) : store.login(body.password)
      publicAttempts.delete(attemptKey)
      setSessionCookie(request, response, session, publicOrigin)
      return json(response, 200, { authorized: true, needsSetup: false })
    }
    if (method === 'POST' && pathname === '/api/admin/logout') {
      store.logout(token)
      setSessionCookie(request, response, { token: '', maxAge: 0 }, publicOrigin)
      return json(response, 200, { authorized: false })
    }

    if (pathname.startsWith('/api/admin/') && !authorized) invalid(401, 'Vui lòng đăng nhập để tiếp tục.')
    if (method === 'GET' && pathname === '/api/admin/coupons') return json(response, 200, store.coupons())
    if (method === 'POST' && pathname === '/api/admin/coupons') return json(response, 201, store.saveCoupon(await readJson(request)))
    const coupon = /^\/api\/admin\/coupons\/([A-Z0-9][A-Z0-9_-]{2,31})$/.exec(pathname)
    if (coupon && method === 'PUT') return json(response, 200, store.saveCoupon(await readJson(request), coupon[1]))
    if (method === 'GET' && pathname === '/api/admin/products') return json(response, 200, store.adminProducts())
    if (method === 'POST' && pathname === '/api/admin/products') return json(response, 201, store.saveProduct(await readJson(request)))
    const product = /^\/api\/admin\/products\/([a-z0-9-]+)(\/publication)?$/.exec(pathname)
    if (product && !product[2] && method === 'GET') return json(response, 200, store.productDraft(product[1]))
    if (product && !product[2] && method === 'PUT') return json(response, 200, store.saveProduct(await readJson(request), product[1]))
    if (product && product[2] && method === 'PUT') {
      const { published } = await readJson(request)
      if (typeof published !== 'boolean') invalid(400, 'Trạng thái đăng không hợp lệ.')
      return json(response, 200, store.publishProduct(product[1], published))
    }
    if (pathname === '/api/admin/media' && method === 'POST') {
      const bytes = await readBytes(request, maxImageBytes)
      const mime = imageMime(bytes)
      if (!mime || mime !== request.headers['content-type']) invalid(415, 'Chỉ hỗ trợ ảnh JPEG, PNG hoặc WebP.')
      return json(response, 201, store.addMedia(mime, bytes))
    }
    if (method === 'GET' && pathname === '/api/admin/orders') return json(response, 200, store.orders())
    const order = /^\/api\/admin\/orders\/(DNS-[0-9A-F]{12})$/.exec(pathname)
    if (order && method === 'PUT') {
      const { status, paid } = await readJson(request)
      return json(response, 200, store.updateOrder(order[1], status, paid))
    }
    invalid(404, 'Không tìm thấy nội dung yêu cầu.')
  }

  function handleRequest(request, response, next) {
    const { pathname, search } = new URL(request.url, 'http://localhost')
    if (pathname.split('/').includes('.local-store')) {
      json(response, 404, { error: 'Không tìm thấy nội dung yêu cầu.' })
      return
    }
    if (pathname === '/admin/') {
      response.writeHead(308, { Location: '/admin' + search })
      response.end()
      return
    }
    if (pathname === '/admin') {
      response.setHeader('Cache-Control', 'no-store')
      response.setHeader('X-Robots-Tag', 'noindex')
    }
    if (!pathname.startsWith('/api/') && !pathname.startsWith('/media/')) return next()
    dispatch(request, response, pathname).catch((error) => {
      if (response.destroyed || response.headersSent) return
      if (!(error instanceof ShopError)) console.error('Shop API:', error.message)
      json(response, error.status || 500, { error: error.status ? error.message : 'Máy chủ gặp lỗi. Vui lòng thử lại.' })
    })
  }
  return { handleRequest, close }
}

export function shopApi() {
  function install(server) {
    const { handleRequest, close } = createShopHandler()
    server.httpServer?.once('close', close)
    server.middlewares.use(handleRequest)
  }

  return { name: 'dinh-nuong-son-shop', configureServer: install, configurePreviewServer: install }
}

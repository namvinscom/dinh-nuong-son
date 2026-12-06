import { parseEnv } from 'node:util'
import { existsSync, readFileSync } from 'node:fs'

import { resolve } from 'node:path'
import { openStore, ShopError } from './store.js'

if (existsSync('.env.local')) process.loadEnvFile('.env.local')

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

function checkOrigin(request, publicOrigin) {
  if (request.headers['sec-fetch-site'] === 'cross-site') invalid(403, 'Yêu cầu từ trang khác bị từ chối.')
  const origin = request.headers.origin
  if (!origin) return
  const protocol = request.socket.encrypted ? 'https://' : 'http://'
  if (origin !== (publicOrigin || protocol + request.headers.host)) invalid(403, 'Yêu cầu từ trang khác bị từ chối.')
}

export function createShopHandler({
  orderConfig = process.env,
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
    if (method !== 'GET' && method !== 'HEAD') checkOrigin(request, publicOrigin)

    const media = /^\/media\/([0-9a-f-]{36})$/.exec(pathname)
    if (media && (method === 'GET' || method === 'HEAD')) {
      const asset = store.media(media[1], false)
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
    if (method === 'POST' && pathname === '/api/orders') {
      const endpoint = orderConfig.GOOGLE_ORDERS_WEBHOOK
      const secret = orderConfig.GOOGLE_ORDERS_SECRET
      if (!endpoint || !secret) invalid(503, 'Cửa hàng đang thiết lập nơi nhận đơn. Vui lòng thử lại sau.')
      const order = store.submitOrder(await readJson(request))
      try {
        // The deployed receiver accepts DNS- followed by exactly twelve hex characters.
        const sheetOrder = /^T[0-9]+$/.test(order.code) ? {
          ...order, code: 'DNS-' + order.code.slice(1).padStart(12, '0'),
          displayCode: order.code, info: { ...order.info, note: [order.code, order.info.note].filter(Boolean).join(' · ') },
        } : order
        const result = await fetch(endpoint, {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ secret, order: sheetOrder }), signal: AbortSignal.timeout(20000),
        })
        if (!result.ok || (await result.json()).code !== sheetOrder.code) throw new Error()
      } catch {
        invalid(503, 'Chưa nhận được xác nhận từ cửa hàng. Vui lòng bấm gửi lại.')
      }
      return json(response, 201, order)
    }
    if (method === 'POST' && pathname === '/api/orders/coupon') {
      limitPublic(request, 'coupon', 30, 'Bạn đã thử nhiều mã ưu đãi. Vui lòng thử lại sau một phút.')
      return json(response, 200, store.quoteCoupon(await readJson(request)))
    }
    if (method === 'POST' && pathname === '/api/orders/track') {
      limitPublic(request, 'tracking', 20, 'Bạn đã tra cứu nhiều lần. Vui lòng thử lại sau một phút.')
      return json(response, 200, store.trackOrders(await readJson(request)))
    }
    invalid(404, 'Không tìm thấy nội dung yêu cầu.')
  }

  function handleRequest(request, response, next) {
    const { pathname } = new URL(request.url, 'http://localhost')
    if (pathname.split('/').includes('.local-store')) {
      json(response, 404, { error: 'Không tìm thấy nội dung yêu cầu.' })
      return
    }
    if (pathname === '/admin' || pathname.startsWith('/admin/')) return json(response, 404, { error: 'Trang không tồn tại.' })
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
    const local = existsSync('.env.local') ? parseEnv(readFileSync('.env.local', 'utf8')) : {}
    const { handleRequest, close } = createShopHandler({ orderConfig: { ...process.env, ...local } })
    server.httpServer?.once('close', close)
    server.middlewares.use(handleRequest)
  }

  return { name: 'dinh-nuong-son-shop', configureServer: install, configurePreviewServer: install }
}

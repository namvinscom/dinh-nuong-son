
import { createHash, randomBytes, randomUUID, scryptSync, timingSafeEqual } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync, unlinkSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import { PRODUCTS, SHOP } from '../src/data.js'
import { cartLineId, COUPON_CODE_PATTERN, normalizeCouponCode, normalizeOrderPhone, ORDER_STATUSES, PAYMENT_LABELS, SHIPPING_FEE } from '../src/shop.js'

export class ShopError extends Error {
  constructor(status, message) {
    super(message)
    this.status = status
  }
}

function requireValue(valid, message, status = 400) {
  if (!valid) throw new ShopError(status, message)
}

function text(value, label, max, required = false) {
  const normalized = typeof value === 'string' ? value.trim() : ''
  requireValue((!required || normalized) && normalized.length <= max, label + ' không hợp lệ.')
  return normalized
}

function digest(value) {
  return createHash('sha256').update(value).digest('hex')
}

function secureMatch(left, right) {
  return timingSafeEqual(Buffer.from(digest(left), 'hex'), Buffer.from(digest(right), 'hex'))
}

function decode(row) {
  return row ? JSON.parse(row) : null
}

const legacyImages = new Set(['./images/product-luc-tra.jpg', './images/product-hong-tra.jpg', ...PRODUCTS.flatMap((product) => [product.image, ...product.gallery.map(({ src }) => src)])])
const sessionDuration = 12 * 60 * 60

function indexOrderPhones(db) {
  db.exec('BEGIN IMMEDIATE')
  try {
    if (!db.prepare('PRAGMA table_info(orders)').all().some(({ name }) => name === 'phone_hash')) {
      db.exec('ALTER TABLE orders ADD COLUMN phone_hash TEXT')
      const update = db.prepare('UPDATE orders SET phone_hash = ? WHERE code = ?')
      for (const { code, data } of db.prepare('SELECT code, data FROM orders').all()) {
        const phone = normalizeOrderPhone(decode(data).info?.phone)
        if (phone) update.run(digest(phone), code)
      }
    }
    db.exec('CREATE INDEX IF NOT EXISTS orders_phone_lookup ON orders (phone_hash); COMMIT')
  } catch (error) {
    db.exec('ROLLBACK')
    throw error
  }
}

export function openStore(directory) {
  mkdirSync(directory, { recursive: true })
  const db = new DatabaseSync(join(directory, 'shop.sqlite'))
  db.exec(
    'PRAGMA busy_timeout = 5000; PRAGMA journal_mode = WAL;' +
    'CREATE TABLE IF NOT EXISTS products (id TEXT PRIMARY KEY, draft TEXT NOT NULL, published TEXT);' +
    'CREATE TABLE IF NOT EXISTS orders (code TEXT PRIMARY KEY, request_id TEXT UNIQUE NOT NULL, signature TEXT NOT NULL, data TEXT NOT NULL, phone_hash TEXT);' +
    'CREATE TABLE IF NOT EXISTS coupons (code TEXT PRIMARY KEY, kind TEXT NOT NULL, value INTEGER NOT NULL, minimum INTEGER NOT NULL, active INTEGER NOT NULL);' +
    'CREATE TABLE IF NOT EXISTS media (id TEXT PRIMARY KEY, mime TEXT NOT NULL, bytes BLOB NOT NULL);' +
    'CREATE TABLE IF NOT EXISTS settings (name TEXT PRIMARY KEY, value TEXT NOT NULL);' +
    'CREATE TABLE IF NOT EXISTS sessions (token TEXT PRIMARY KEY, expires INTEGER NOT NULL);'
  )
  indexOrderPhones(db)
  const getSetting = db.prepare('SELECT value FROM settings WHERE name = ?')
  const addSetting = db.prepare('INSERT INTO settings (name, value) VALUES (?, ?)')
  const seed = db.prepare('INSERT OR IGNORE INTO products (id, draft, published) VALUES (?, ?, ?)')
  for (const product of PRODUCTS) {
    const serialized = JSON.stringify(product)
    seed.run(product.id, serialized, serialized)
    const oldImage = product.id === 'luc-tra-co-thu' ? './images/product-luc-tra.jpg' : './images/product-hong-tra.jpg'
    for (const column of ['draft', 'published']) {
      const row = db.prepare('SELECT ' + column + ' AS value FROM products WHERE id = ?').get(product.id)
      const existing = JSON.parse(row.value)
      if (existing?.image !== oldImage) continue
      existing.image = product.image
      existing.gallery = [...product.gallery, ...(existing.gallery || []).filter((photo) => photo.src !== oldImage)]
      db.prepare('UPDATE products SET ' + column + ' = ? WHERE id = ? AND ' + column + ' = ?').run(JSON.stringify(existing), product.id, row.value)
    }
  }

  const setupFile = join(directory, 'setup-code.txt')
  if (!getSetting.get('password') && !existsSync(setupFile)) {
    try {
      writeFileSync(setupFile, randomBytes(16).toString('hex') + '\n', { mode: 0o600, flag: 'wx' })
    } catch (error) {
      if (error.code !== 'EEXIST') throw error
    }
  }

  const list = db.prepare('SELECT * FROM products ORDER BY rowid')
  const find = db.prepare('SELECT * FROM products WHERE id = ?')
  const findMedia = db.prepare('SELECT mime, bytes FROM media WHERE id = ?')
  const hasMedia = db.prepare('SELECT 1 FROM media WHERE id = ?')
  const session = db.prepare('SELECT 1 FROM sessions WHERE token = ? AND expires > ?')
  const insertOrder = db.prepare('INSERT INTO orders (code, request_id, signature, data, phone_hash) VALUES (?, ?, ?, ?, ?)')
  const priorOrder = db.prepare('SELECT signature, data FROM orders WHERE request_id = ?')
  const findCoupon = db.prepare('SELECT code, kind, value, minimum, active FROM coupons WHERE code = ?')
  const listCoupons = db.prepare('SELECT code, kind, value, minimum, active FROM coupons ORDER BY active DESC, code')
  const insertCoupon = db.prepare('INSERT INTO coupons (code, kind, value, minimum, active) VALUES (?, ?, ?, ?, ?) ON CONFLICT(code) DO NOTHING')
  const updateCoupon = db.prepare('UPDATE coupons SET kind = ?, value = ?, minimum = ?, active = ? WHERE code = ?')
  const findOrder = db.prepare('SELECT data FROM orders WHERE code = ?')
  const findOrdersByPhone = db.prepare(
    "SELECT substr(code, -4) AS codeEnding, json_extract(data, '$.status') AS status " +
    'FROM orders WHERE phone_hash = ? ORDER BY rowid DESC LIMIT 5'
  )
  const now = () => Math.floor(Date.now() / 1000)

  function catalog() {
    return list.all().flatMap((row) => row.published ? [decode(row.published)] : [])
  }

  function describe(row) {
    return { ...decode(row.draft), isPublished: Boolean(row.published), hasChanges: row.draft !== row.published }
  }

  function productDraft(id) {
    const row = find.get(id)
    requireValue(row, 'Không tìm thấy sản phẩm.', 404)
    return describe(row)
  }

  function newSession() {
    db.prepare('DELETE FROM sessions WHERE expires <= ?').run(now())
    const token = randomBytes(32).toString('hex')
    db.prepare('INSERT INTO sessions (token, expires) VALUES (?, ?)').run(digest(token), now() + sessionDuration)
    return { token, maxAge: sessionDuration }
  }

  function normalizeProduct(input, id) {
    const type = text(input.type, 'Dòng trà', 20, true)
    requireValue(['Lục trà', 'Hồng trà'].includes(type), 'Chọn Lục trà hoặc Hồng trà.')
    const name = text(input.name, 'Tên sản phẩm', 110, true)
    requireValue(Array.isArray(input.variants) && input.variants.length > 0 && input.variants.length <= 12, 'Thêm từ 1 đến 12 quy cách.')
    const weights = new Set()
    const variants = input.variants.map((variant) => {
      const weight = text(variant?.weight, 'Tên quy cách', 45, true)
      const key = cartLineId(id, { weight })
      requireValue(!weights.has(key), 'Mỗi quy cách cần có tên riêng.')
      weights.add(key)
      const price = Number(variant?.price)
      requireValue(Number.isSafeInteger(price) && price > 0 && price <= 100000000, 'Giá phải là số nguyên từ 1 đến 100.000.000 ₫.')
      if (variant?.listPrice == null || variant.listPrice === '') return { weight, price }
      const listPrice = Number(variant.listPrice)
      requireValue(Number.isSafeInteger(listPrice) && listPrice > price && listPrice <= 100000000,
        'Giá niêm yết phải cao hơn giá bán và không vượt quá 100.000.000 ₫.')
      return { weight, price, listPrice }
    })
    requireValue(Array.isArray(input.gallery) && input.gallery.length <= 12, 'Tối đa 12 ảnh cho mỗi sản phẩm.')
    const gallery = input.gallery.map((image) => {
      const src = text(image?.src, 'Đường dẫn ảnh', 180, true)
      const mediaId = /^\/media\/([0-9a-f-]{36})$/.exec(src)?.[1]
      requireValue(legacyImages.has(src) || (mediaId && hasMedia.get(mediaId)), 'Ảnh không có trong cửa hàng.')
      return { src, alt: text(image.alt, 'Mô tả ảnh', 160) }
    })
    const hints = input.brewing || {}
    requireValue(Array.isArray(input.highlights) && input.highlights.length <= 12, 'Tối đa 12 đặc điểm.')
    return {
      id, name, type,
      desc: text(input.desc, 'Mô tả ngắn', 450),
      descLong: text(input.descLong, 'Mô tả chi tiết', 6000),
      harvest: text(input.harvest, 'Vụ thu hái', 70),
      origin: 'Tà Xùa, Sơn La',
      highlights: input.highlights.map((line) => text(line, 'Đặc điểm sản phẩm', 250)).filter(Boolean),
      brewing: {
        waterTemp: text(hints.waterTemp, 'Nhiệt độ nước', 80),
        ratio: text(hints.ratio, 'Tỉ lệ pha', 80),
        steepTime: text(hints.steepTime, 'Thời gian hãm', 80),
      },
      variants,
      unit: variants[0].weight,
      price: variants[0].price,
      gallery,
      image: gallery[0]?.src || '',
    }
  }

  function readCartLines(lines) {
    requireValue(Array.isArray(lines) && lines.length > 0 && lines.length <= 60, 'Giỏ hàng không hợp lệ.')
    const quantityById = new Map()
    for (const line of lines) {
      const id = text(line?.id, 'Quy cách', 130, true)
      requireValue(Number.isInteger(line.qty) && line.qty > 0 && line.qty <= 99 && !quantityById.has(id), 'Số lượng mỗi quy cách phải từ 1 đến 99.')
      quantityById.set(id, line.qty)
    }
    return quantityById
  }

  function couponDiscount(code, total) {
    if (!code) return 0
    const coupon = findCoupon.get(code)
    requireValue(coupon?.active, 'Mã ưu đãi không tồn tại hoặc đã ngừng áp dụng.')
    const minimum = coupon.kind === 'fixed' ? Math.max(coupon.minimum, coupon.value + 1) : coupon.minimum
    requireValue(total >= minimum, 'Mã này áp dụng cho tiền hàng từ ' + minimum.toLocaleString('vi-VN') + '₫.')
    return coupon.kind === 'percent' ? Math.floor(total * coupon.value / 100) : coupon.value
  }

  function priceCart(quantityById, couponCode) {
    const items = []
    for (const product of catalog()) {
      for (const variant of product.variants) {
        const id = cartLineId(product.id, variant)
        const qty = quantityById.get(id)
        if (qty) items.push({ id, name: product.name, unit: variant.weight, price: variant.price, qty })
      }
    }
    requireValue(items.length === quantityById.size, 'Một quy cách đã ngừng bán. Vui lòng tải lại giỏ hàng.', 409)
    const total = items.reduce((sum, item) => sum + item.price * item.qty, 0)
    const shippingFee = total >= SHOP.freeShipFrom ? 0 : SHIPPING_FEE
    const discount = couponDiscount(couponCode, total)
    return { items, total, shippingFee, discount, finalTotal: total - discount + shippingFee }
  }

  function readCouponCode(value) {
    const code = normalizeCouponCode(value)
    requireValue(COUPON_CODE_PATTERN.test(code), 'Mã ưu đãi cần có 3–32 ký tự chữ, số, gạch ngang hoặc gạch dưới.')
    return code
  }

  function writeOrder(body) {
    const requestId = text(body.requestId, 'Mã yêu cầu', 80, true)
    requireValue(/^[0-9a-f-]{36}$/i.test(requestId), 'Mã yêu cầu không hợp lệ.')
    const method = text(body.method, 'Phương thức thanh toán', 8, true)
    requireValue(Object.hasOwn(PAYMENT_LABELS, method), 'Phương thức thanh toán không hợp lệ.')
    const input = body.info || {}
    const info = {
      name: text(input.name, 'Họ tên', 120, true),
      phone: text(input.phone, 'Số điện thoại', 24, true),
      address: text(input.address, 'Địa chỉ', 350, true),
      note: text(input.note, 'Ghi chú', 1000),
    }
    const quantityById = readCartLines(body.lines)
    const couponCode = body.couponCode == null || body.couponCode === '' ? undefined : readCouponCode(body.couponCode)
    const signature = digest(JSON.stringify({ method, info, lines: [...quantityById].sort(), couponCode }))
    const previous = priorOrder.get(requestId)
    if (previous) {
      requireValue(previous.signature === signature, 'Lần gửi lại có nội dung khác đơn hàng đã lưu.', 409)
      return decode(previous.data)
    }
    const phone = normalizeOrderPhone(info.phone)
    requireValue(phone, 'Vui lòng nhập số điện thoại hợp lệ.')

    const { items, total, shippingFee, discount, finalTotal } = priceCart(quantityById, couponCode)
    requireValue(body.expectedTotal === finalTotal, 'Tổng tiền đã thay đổi. Vui lòng cập nhật mã ưu đãi hoặc tải lại giỏ hàng.', 409)

    const { value: sequence } = db.prepare(
      "INSERT INTO settings(name,value) VALUES ('order_sequence','1') " +
      "ON CONFLICT(name) DO UPDATE SET value = CAST(value AS INTEGER) + 1 RETURNING value"
    ).get()
    const code = 'T' + sequence.padStart(3, '0')
    const order = { code, createdAt: new Date().toISOString(), status: 'new', method, info, items, total, shippingFee, finalTotal,
      ...(couponCode ? { couponCode, discount } : {}) }
    insertOrder.run(code, requestId, signature, JSON.stringify(order), digest(phone))
    return order
  }

  return {
    close: () => db.close(),
    needsSetup: () => !getSetting.get('password'),
    setup(code, password) {
      requireValue(!getSetting.get('password'), 'Tài khoản đã được thiết lập.', 409)
      requireValue(typeof code === 'string' && code.length <= 64 && secureMatch(code.trim(), readFileSync(setupFile, 'utf8').trim()), 'Mã thiết lập không đúng.', 401)
      requireValue(typeof password === 'string' && password.length >= 12 && password.length <= 128, 'Mật khẩu cần từ 12 đến 128 ký tự.')
      const salt = randomBytes(16).toString('hex')
      addSetting.run('password', salt + ':' + scryptSync(password, salt, 64).toString('hex'))
      try { unlinkSync(setupFile) } catch { /* The code cannot be reused after setup. */ }
      return newSession()
    },
    login(password) {
      const account = getSetting.get('password')
      requireValue(account && typeof password === 'string' && password.length <= 128, 'Mật khẩu không đúng.', 401)
      const [salt, expected] = account.value.split(':')
      requireValue(timingSafeEqual(scryptSync(password, salt, 64), Buffer.from(expected, 'hex')), 'Mật khẩu không đúng.', 401)
      return newSession()
    },
    signedIn: (token) => /^[0-9a-f]{64}$/.test(token || '') && Boolean(session.get(digest(token), now())),
    logout(token) {
      if (token) db.prepare('DELETE FROM sessions WHERE token = ?').run(digest(token))
    },
    catalog,
    coupons: () => listCoupons.all().map((row) => ({ ...row, active: Boolean(row.active) })),
    saveCoupon(body, existingCode) {
      const code = readCouponCode(existingCode ?? body.code)
      const { kind, active } = body
      requireValue(kind === 'fixed' || kind === 'percent', 'Chọn loại ưu đãi hợp lệ.')
      requireValue(typeof active === 'boolean', 'Chọn trạng thái của mã.')
      const value = Number(body.value)
      const minimum = Number(body.minimum ?? 0)
      const maximum = kind === 'percent' ? 99 : 100000000
      requireValue(Number.isSafeInteger(value) && value >= 1 && value <= maximum,
        kind === 'percent' ? 'Mức giảm theo phần trăm cần từ 1 đến 99.' : 'Số tiền giảm cần từ 1 đến 100.000.000₫.')
      requireValue(Number.isSafeInteger(minimum) && minimum >= 0 && minimum <= 100000000,
        'Tiền hàng tối thiểu cần từ 0 đến 100.000.000₫.')
      if (existingCode) {
        requireValue(updateCoupon.run(kind, value, minimum, Number(active), code).changes, 'Không tìm thấy mã ưu đãi.', 404)
      } else {
        requireValue(insertCoupon.run(code, kind, value, minimum, Number(active)).changes, 'Mã ưu đãi này đã tồn tại.', 409)
      }
      return { code, kind, value, minimum, active }
    },
    quoteCoupon(body) {
      const code = readCouponCode(body.code)
      const { total, shippingFee, discount, finalTotal } = priceCart(readCartLines(body.lines), code)
      return { code, total, shippingFee, discount, finalTotal }
    },
    adminProducts: () => list.all().map(describe),
    productDraft,
    saveProduct(input, id) {
      if (id) productDraft(id)
      const productId = id || 'tra-' + randomUUID()
      const product = JSON.stringify(normalizeProduct(input, productId))
      if (id) db.prepare('UPDATE products SET draft = ? WHERE id = ?').run(product, id)
      else db.prepare('INSERT INTO products (id, draft) VALUES (?, ?)').run(productId, product)
      return productDraft(productId)
    },
    publishProduct(id, published) {
      const product = productDraft(id)
      if (published) requireValue(product.image, 'Thêm ảnh sản phẩm trước khi đăng.')
      db.prepare('UPDATE products SET published = CASE WHEN ? THEN draft ELSE NULL END WHERE id = ?').run(Number(published), id)
      return productDraft(id)
    },
    addMedia(mime, bytes) {
      const id = randomUUID()
      db.prepare('INSERT INTO media (id, mime, bytes) VALUES (?, ?, ?)').run(id, mime, bytes)
      return { src: '/media/' + id, alt: '' }
    },
    media(id, authorized) {
      const src = '/media/' + id
      if (!authorized && !catalog().some((product) => product.gallery?.some((image) => image.src === src))) return null
      return findMedia.get(id)
    },
    submitOrder(body) {
      db.exec('BEGIN IMMEDIATE')
      try {
        const order = writeOrder(body)
        db.exec('COMMIT')
        return order
      } catch (error) {
        db.exec('ROLLBACK')
        throw error
      }
    },
    orders: () => db.prepare('SELECT data FROM orders ORDER BY rowid DESC').all().map(({ data }) => decode(data)),
    trackOrders(body) {
      const phone = normalizeOrderPhone(body.phone)
      requireValue(phone, 'Vui lòng nhập số điện thoại hợp lệ.')
      return findOrdersByPhone.all(digest(phone))
    },
    updateOrder(code, status, paid) {
      requireValue(Object.hasOwn(ORDER_STATUSES, status), 'Trạng thái không hợp lệ.')
      requireValue(typeof paid === 'boolean', 'Chọn trạng thái thanh toán hợp lệ.')
      const row = findOrder.get(code)
      requireValue(row, 'Không tìm thấy đơn hàng.', 404)
      const order = { ...decode(row.data), status, paid, updatedAt: new Date().toISOString() }
      db.prepare('UPDATE orders SET data = ? WHERE code = ?').run(JSON.stringify(order), code)
      return order
    },
  }
}

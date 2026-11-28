import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  SHOP,
  BANK_INFO,
  PRODUCTS,
  FAQS,
  PRESS_ARTICLES,
  TEA_COMPARISON,
  fmt,
} from './data'
import { cartLineId, normalizeCouponCode, normalizeOrderPhone, productGallery, SHIPPING_FEE } from './shop'
import { shopRequest } from './shopApi'
import OrderTracking from './OrderTracking.jsx'

const staticPages = import.meta.env.MODE === 'pages'

/* ══════════════════════════════════════════════
   ANALYTICS TRACKER HELPER
══════════════════════════════════════════════ */
const trackEvent = (action, params = {}) => {
  if (typeof window !== 'undefined' && typeof window.gtag === 'function') {
    try {
      window.gtag('event', action, params)
    } catch {
      /* ignore */
    }
  }
}

/* ══════════════════════════════════════════════
   CART HOOK
══════════════════════════════════════════════ */
const useCart = () => {
  const [cart, setCart] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('dns-cart-v3')) || {}
    } catch {
      return {}
    }
  })
  useEffect(() => localStorage.setItem('dns-cart-v3', JSON.stringify(cart)), [cart])
  const add = (id, n = 1) => setCart((c) => ({ ...c, [id]: Math.min(99, (c[id] || 0) + n) }))
  const set = (id, n) =>
    setCart((c) => {
      const x = { ...c }
      if (n <= 0) delete x[id]
      else x[id] = n
      return x
    })
  const clear = () => setCart({})
  return { cart, add, set, clear }
}

/* ══════════════════════════════════════════════
   TOAST SYSTEM (CHỈ DÙNG TEXT VÀ DẤU CHECK)
══════════════════════════════════════════════ */
function ToastContainer({ toasts }) {
  return (
    <div className="toast-wrap" aria-live="polite">
      {toasts.map((t) => (
        <div key={t.id} className={`toast ${t.leaving ? 'toast-out' : 'toast-in'}`}>
          <span className="toast-check">✓</span>
          <span>{t.msg}</span>
        </div>
      ))}
    </div>
  )
}

const useToast = () => {
  const [toasts, setToasts] = useState([])
  const push = useCallback((msg) => {
    const id = crypto.randomUUID()
    setToasts((t) => [...t, { id, msg, leaving: false }])
    setTimeout(() => {
      setToasts((t) => t.map((x) => (x.id === id ? { ...x, leaving: true } : x)))
      setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 400)
    }, 2600)
  }, [])
  return { toasts, push }
}

const currentYear = new Date().getFullYear()
const zaloUrl = `https://zalo.me/${SHOP.zalo}`
const cartTrackingHash = '#gio-hang/tra-cuu'
const navigation = [
  ['#san-pham', 'Bộ sưu tập'],
  ['#cau-chuyen', 'Di sản Tà Xùa'],
  ['#van-hoa-tra', 'Văn hóa trà'],
  ['#lien-he', 'Liên hệ'],
]

function Brand() {
  return (
    <a className="brand-logo" href="#top" aria-label={`${SHOP.name} – Trang chủ`}>
      <img src={SHOP.logo} alt="" width="50" height="50" />
      <span>
        <strong>{SHOP.name}</strong>
        <small>Trà Shan Tuyết Tà Xùa</small>
      </span>
    </a>
  )
}

const promoMessages = [
  `Miễn phí vận chuyển toàn quốc cho đơn từ ${fmt(SHOP.freeShipFrom)}`,
  'Trà Shan Tuyết cổ thụ Tà Xùa',
  'COD đồng kiểm khi nhận hàng',
  'Tư vấn chọn trà qua Zalo',
]

function PromoBar() {
  const [paused, setPaused] = useState(false)

  return (
    <div className="promo-bar">
      <div className="promo-window">
        <div className="promo-track" data-paused={paused}>
          {[false, true].map((duplicate) => (
            <ul className="promo-messages" key={String(duplicate)} aria-hidden={duplicate || undefined}>
              {promoMessages.map((message) => <li key={message}>{message}</li>)}
            </ul>
          ))}
        </div>
      </div>
      <button
        className="promo-toggle"
        type="button"
        aria-label={paused ? 'Tiếp tục chạy thông báo' : 'Tạm dừng thông báo chạy'}
        title={paused ? 'Tiếp tục' : 'Tạm dừng'}
        onClick={() => setPaused((previous) => !previous)}
      >
        <svg viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
          <path d={paused ? 'M6 4l10 6L6 16z' : 'M5.5 4h3v12h-3zm6 0h3v12h-3z'} />
        </svg>
      </button>
    </div>
  )
}

function Header({ count, hash }) {
  const [menuOpen, setMenuOpen] = useState(false)

  useEffect(() => {
    const close = () => setMenuOpen(false)
    const handleKey = (event) => {
      if (event.key === 'Escape') close()
    }
    window.addEventListener('hashchange', close)
    window.addEventListener('keydown', handleKey)
    return () => {
      window.removeEventListener('hashchange', close)
      window.removeEventListener('keydown', handleKey)
    }
  }, [])

  return (
    <>
      <PromoBar />
      <header className="site-header">
        <nav className="nav shell" aria-label="Điều hướng chính">
          <Brand />
          <div className={`nav-links ${menuOpen ? 'is-open' : ''}`} id="site-menu">
            {navigation.map(([href, label]) => (
              <a
                key={href}
                href={href}
                aria-current={hash === href || hash.startsWith(href + '/') ? 'location' : undefined}
                onClick={() => setMenuOpen(false)}
              >
                {label}
              </a>
            ))}
          </div>
          <div className="nav-actions">
            <a className="cart-btn" id="open-cart" href="#gio-hang">
              Giỏ hàng <span>{count}</span>
            </a>
            <button
              type="button"
              className="menu-toggle"
              aria-controls="site-menu"
              aria-expanded={menuOpen}
              aria-label={menuOpen ? 'Đóng menu' : 'Mở menu'}
              onClick={() => setMenuOpen((open) => !open)}
            >
              <span></span><span></span>
            </button>
          </div>
        </nav>
      </header>
    </>
  )
}

function QuickContact() {
  return (
    <nav className="quick-contact" aria-label="Liên hệ nhanh">
      <a className="quick-contact-page" href={SHOP.facebook} target="_blank" rel="noreferrer" aria-label="Mở trang Facebook Đỉnh Nương Sơn" title="Facebook" onClick={() => trackEvent('fab_facebook_click')}>
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path fill="currentColor" d="M14 22v-9h3l.5-3.5H14V7.3c0-1 .3-1.7 1.8-1.7h1.9V2.4a24 24 0 0 0-2.8-.2c-2.8 0-4.7 1.7-4.7 4.8v2.5H7V13h3.2v9z" />
        </svg>
      </a>
      <a className="quick-contact-zalo" href={zaloUrl} target="_blank" rel="noreferrer" aria-label="Nhắn Zalo Đỉnh Nương Sơn" title="Zalo" onClick={() => trackEvent('fab_zalo_click')}>
        <span aria-hidden="true">Zalo</span>
      </a>
      <a className="quick-contact-phone" href={`tel:${SHOP.phone}`} aria-label={`Gọi ${SHOP.hotlineDisplay}`} title={`Gọi ${SHOP.hotlineDisplay}`} onClick={() => trackEvent('fab_call_click')}>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M7.2 3.5 4.7 4.6a2 2 0 0 0-1.2 2.2c1 6.8 6.4 12.1 13.2 13.2a2 2 0 0 0 2.2-1.2l1.1-2.6-4.4-2.1-1.7 1.7a12.5 12.5 0 0 1-6.1-6.1l1.7-1.8z" />
        </svg>
      </a>
    </nav>
  )
}

function Hero() {
  return (
    <section className="hero" id="top">
      <img className="hero-photo" src="./images/hero.jpg" alt="" fetchPriority="high" />
      <div className="hero-inner shell">
        <div className="hero-copy">
          <p className="eyebrow"><span /> Tà Xùa</p>
          <h1>Trà Shan Tuyết <em>Đỉnh Nương Sơn</em></h1>
          <p className="lead">
            Từ những gốc chè cổ thụ trên đỉnh Tà Xùa. Một vị thanh của Lục Trà, một vị ngọt ấm của Hồng Trà.
          </p>
          <div className="cta">
            <a className="btn btn-gold" href="#san-pham">Khám phá bộ sưu tập</a>
            <a className="hero-link" href="#cau-chuyen">Câu chuyện di sản</a>
          </div>
        </div>
      </div>
    </section>
  )
}

function ProductCard({ p, onAdd }) {
  const isRed = p.type === 'Hồng trà'
  const href = `#san-pham/${p.id}`
  const { price, listPrice, weight } = p.variants[0]
  return (
    <article data-reveal="" className={`card ${isRed ? 'tea-red' : 'tea-green'}`} id={`product-${p.id}`}>
      <a className="card-img" href={href} aria-label={`Xem ${p.name}`}>
        <img src={p.image} alt={p.name} loading="lazy" />
      </a>
      <div className="card-body">
        <p className="eyebrow">{isRed ? 'Hồng Trà · Hương mật ong rừng' : 'Lục Trà · Hương lúa mới và hoa cỏ'}</p>
        <h3><a href={href}>{p.name}</a></h3>
        <p>{p.desc}</p>
        <div className="card-foot">
          <div className="product-price"><strong>{fmt(price)}</strong><small>/ {weight}</small>{listPrice && <del title="Giá niêm yết">{fmt(listPrice)}</del>}</div>
          <button className="btn btn-outline" id={`add-${p.id}`} onClick={() => onAdd(p.id)}>
            Thêm vào giỏ
          </button>
        </div>
      </div>
    </article>
  )
}

function ProductPhotos({ product }) {
  const [selected, setSelected] = useState(0)
  const photos = productGallery(product)
  const photo = photos[selected] || photos[0]

  return (
    <div className="product-page-media">
      {photo ? <img className="product-main-img" src={photo.src} alt={photo.alt || product.name} /> :
        <p className="image-caption">Chưa có ảnh sản phẩm.</p>}
      {photos.length > 1 && (
        <div className="product-photo-thumbnails" aria-label="Ảnh sản phẩm">
          {photos.map((image, index) => (
            <button type="button" key={image.src} aria-label={'Xem ảnh ' + (index + 1)} aria-pressed={selected === index} onClick={() => setSelected(index)}>
              <img src={image.src} alt="" loading="lazy" />
            </button>
          ))}
        </div>
      )}
      <div className="image-caption">{product.origin}</div>
    </div>
  )
}


function ProductDetailView({ product: p, products = [], onAddToCart, preview = false }) {
  const [variantIdx, setVariantIdx] = useState(0)
  const [qty, setQty] = useState(1)
  const variant = p.variants[variantIdx] || p.variants[0]
  const otherProduct = products.find((product) => product.type !== p.type) || products.find((product) => product.id !== p.id)
  const isRed = p.type === 'Hồng trà'

  useEffect(() => {
    if (!preview) trackEvent('view_item', { item_id: p.id, item_name: p.name, price: p.price })
  }, [p, preview])

  return (
    <main className={`product-page section ${isRed ? 'tea-red' : 'tea-green'}`}>
      {!preview && (
        <nav className="breadcrumbs" aria-label="Đường dẫn">
          <a href="#top">Trang chủ</a><span aria-hidden="true">/</span>
          <a href="#san-pham">Bộ sưu tập</a><span aria-hidden="true">/</span>
          <span aria-current="page">{p.type}</span>
        </nav>
      )}
      <div className="product-page-container">
        <ProductPhotos product={p} />
        <div className="product-page-info">
          <p className="eyebrow">{p.type}{p.harvest && " · " + p.harvest}</p>
          <h1>{p.name}</h1>
          <p className="product-intro">{p.desc}</p>
          <div className="p-price-row product-price"><strong>{fmt(variant.price)}</strong><span>/ {variant.weight.split(' (')[0]}</span>{variant.listPrice && <del title="Giá niêm yết">{fmt(variant.listPrice)}</del>}</div>
          <fieldset className="p-section">
            <legend>Quy cách đóng gói</legend>
            <div className="p-variants-list">
              {p.variants.map((option, index) => (
                <button
                  key={option.weight}
                  type="button"
                  aria-pressed={index === variantIdx}
                  onClick={() => {
                    setVariantIdx(index)
                    setQty(1)
                  }}
                >
                  <span>{option.weight}</span><small>{fmt(option.price)}</small>
                </button>
              ))}
            </div>
          </fieldset>
          <div className="p-quantity-row">
            <strong>Số lượng</strong>
            <div className="p-qty-controls">
              <button aria-label="Giảm số lượng" disabled={qty === 1} onClick={() => setQty((value) => value - 1)}>−</button>
              <span>{qty}</span>
              <button aria-label="Tăng số lượng" disabled={qty >= 99} onClick={() => setQty((value) => value + 1)}>+</button>
            </div>
            <span className="p-total-preview">Tạm tính <strong>{fmt(variant.price * qty)}</strong></span>
          </div>
          {!preview && (
            <div className="p-actions">
              <button className="btn btn-primary-lg" onClick={() => onAddToCart(p.id, qty, p.name, variant)}>Thêm vào giỏ hàng</button>
              <a
                className="btn btn-outline"
                href={`${zaloUrl}?text=${encodeURIComponent(`Chào Đỉnh Nương Sơn, tôi quan tâm sản phẩm ${p.name} (${variant.weight}). Hãy tư vấn cho tôi!`)}`}
                target="_blank"
                rel="noreferrer"
                onClick={() => trackEvent('contact_zalo', { product: p.name })}
              >Đặt qua Zalo</a>
            </div>
          )}
          <p className="delivery-note">Đồng kiểm khi nhận hàng · Miễn phí vận chuyển cho đơn từ {fmt(SHOP.freeShipFrom)}</p>
        </div>
      </div>
      <div className="product-editorial" data-reveal="">
        <div>
          <p className="eyebrow">Từ nương chè đến ấm trà</p>
          <h2>Hương vị & cách chế biến</h2>
          {p.descLong.split('\n\n').map((para) => <p key={para}>{para}</p>)}
          <ul>{p.highlights.map((highlight) => <li key={highlight}>{highlight}</li>)}</ul>
        </div>
        {Object.values(p.brewing).some(Boolean) && (
          <div className="brewing-box">
            <h3>Cách pha trà</h3>
            <dl>
              <dt>Nhiệt độ nước</dt><dd>{p.brewing.waterTemp}</dd>
              <dt>Tỉ lệ trà và nước</dt><dd>{p.brewing.ratio}</dd>
              <dt>Thời gian hãm</dt><dd>{p.brewing.steepTime}</dd>
            </dl>
          </div>
        )}
      </div>
      {otherProduct && !preview && (
        <section className="related-section">
          <p className="eyebrow">Bộ sưu tập Shan Tuyết</p>
          <h2>Khám phá dòng trà còn lại</h2>
          <a className="btn btn-outline" href={`#san-pham/${otherProduct.id}`}>{otherProduct.name}</a>
        </section>
      )}
    </main>
  )
}

function StaticCheckout({ items, total, shippingFee }) {
  const [paymentMethod, setPaymentMethod] = useState('cod')
  const [copyStatus, setCopyStatus] = useState('')
  const paymentLabel = paymentMethod === 'cod' ? 'Thanh toán khi nhận hàng (COD)' : 'Chuyển khoản ngân hàng'
  const message = [
    'Chào Đỉnh Nương Sơn, mình muốn đặt trà:',
    ...items.map(({ name, unit, qty }) => `• ${name} · ${unit} × ${qty}`),
    `Tổng dự kiến: ${fmt(total + shippingFee)}`,
    `Hình thức thanh toán mong muốn: ${paymentLabel}`,
    'Nhờ cửa hàng xác nhận đơn giúp mình.',
  ].join('\n')

  async function copyOrder() {
    try {
      await navigator.clipboard.writeText(message)
      setCopyStatus('Đã sao chép. Bạn có thể dán vào tin nhắn Zalo hoặc Facebook.')
    } catch {
      setCopyStatus('Bạn có thể nhắn các món trà đã chọn cho cửa hàng.')
    }
  }

  return (
    <section className="checkout-card static-checkout" aria-labelledby="static-checkout-title">
      <h2 id="static-checkout-title">Giao hàng & thanh toán</h2>
      <div className="checkout-summary">
        <div className="summary-row"><span>Tiền trà</span><strong>{fmt(total)}</strong></div>
        <div className="summary-row"><span>Phí giao dự kiến</span><strong>{shippingFee ? fmt(shippingFee) : 'Miễn phí'}</strong></div>
        <div className="summary-total"><span>Tổng dự kiến</span><strong>{fmt(total + shippingFee)}</strong></div>
      </div>
      <fieldset className="static-payment">
        <legend>Cách thanh toán</legend>
        <div className="payment-options-grid">
          {[['cod', 'Thanh toán khi nhận hàng (COD)'], ['bank', 'Chuyển khoản ngân hàng']].map(([value, label]) => (
            <label className={`payment-option-card ${paymentMethod === value ? 'active' : ''}`} key={value}>
              <input type="radio" name="static-payment" value={value} checked={paymentMethod === value}
                onChange={() => { setPaymentMethod(value); setCopyStatus('') }} />
              <strong>{label}</strong>
            </label>
          ))}
        </div>
      </fieldset>
      <p>Gửi giỏ hàng qua Zalo hoặc Facebook, hoặc gọi để cửa hàng xác nhận đơn và phí giao.
        {paymentMethod === 'bank' && ' Cửa hàng sẽ gửi thông tin chuyển khoản sau khi xác nhận.'}</p>
      <div className="static-checkout-actions">
        <a className="btn" href={zaloUrl + '?text=' + encodeURIComponent(message)} target="_blank" rel="noreferrer">Mở Zalo để đặt trà</a>
        <a className="btn btn-outline" href={SHOP.facebook} target="_blank" rel="noreferrer">Mở Facebook cửa hàng</a>
        <button className="btn btn-outline" type="button" onClick={copyOrder}>Sao chép giỏ hàng</button>
        <a className="btn btn-outline" href={`tel:${SHOP.phone}`}>Gọi cửa hàng</a>
      </div>
      {copyStatus && <p role="status">{copyStatus}</p>}
    </section>
  )
}

function FullPageCartView({ cart, products, onUpdateQty, onClear, onBackToShop, showTracking }) {
  const [info, setInfo] = useState({ name: '', phone: '', address: '', note: '' })
  const [paymentMethod, setPaymentMethod] = useState('cod')
  const [orderDone, setOrderDone] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [orderError, setOrderError] = useState('')
  const [couponInput, setCouponInput] = useState('')
  const [couponQuote, setCouponQuote] = useState(null)
  const [couponBusy, setCouponBusy] = useState(false)
  const [couponError, setCouponError] = useState('')
  const attempt = useRef(null)
  const [lastOrderDetails, setLastOrderDetails] = useState(null)

  const items = useMemo(
    () =>
      products.flatMap((product) => product.variants.flatMap((variant) => {
        const id = cartLineId(product.id, variant)
        const qty = cart[id]
        return qty > 0 ? [{ ...product, id, unit: variant.weight, price: variant.price, qty }] : []
      })),
    [cart, products]
  )

  const total = items.reduce((s, i) => s + i.price * i.qty, 0)
  const isFreeShip = total >= SHOP.freeShipFrom
  const shippingFee = isFreeShip ? 0 : SHIPPING_FEE
  const lines = items.map(({ id, qty }) => ({ id, qty }))
  const cartKey = JSON.stringify(items.map(({ id, qty, price }) => [id, qty, price]))
  const couponCode = normalizeCouponCode(couponInput)
  const appliedCoupon = couponQuote?.code === couponCode && couponQuote.cartKey === cartKey ? couponQuote : null
  const finalTotal = appliedCoupon?.finalTotal ?? total + shippingFee
  const neededForFreeShip = Math.max(0, SHOP.freeShipFrom - total)
  const freeShipPercent = Math.min(100, (total / SHOP.freeShipFrom) * 100)

  const isValid = items.length > 0 && info.name.trim() && info.phone.trim() && info.address.trim()
  const canPlaceOrder = isValid && !submitting && !couponBusy && (!couponCode || appliedCoupon)

  const changeCoupon = (value) => {
    setCouponInput(value)
    setCouponQuote(null)
    setCouponError('')
    setOrderError('')
  }

  const applyCoupon = async (event) => {
    event.preventDefault()
    if (!couponCode || couponBusy || submitting) return
    setCouponBusy(true)
    setCouponQuote(null)
    setCouponError('')
    setOrderError('')
    try {
      const quote = await shopRequest('/orders/coupon', { method: 'POST', data: { code: couponCode, lines } })
      if (quote.total !== total || quote.shippingFee !== shippingFee) {
        throw new Error('Giá sản phẩm đã thay đổi. Vui lòng tải lại giỏ hàng.')
      }
      setCouponQuote({ ...quote, cartKey })
    } catch (error) {
      setCouponError(error.message)
    } finally {
      setCouponBusy(false)
    }
  }

  const handleCompleteOrder = async () => {
    if (!canPlaceOrder) return
    if (!normalizeOrderPhone(info.phone)) {
      setOrderError('Vui lòng nhập số điện thoại hợp lệ.')
      return
    }
    const orderInput = {
      lines,
      couponCode: appliedCoupon?.code,
      expectedTotal: finalTotal,
      method: paymentMethod,
      info,
    }
    const signature = JSON.stringify(orderInput)
    if (attempt.current?.signature !== signature) {
      attempt.current = { signature, requestId: crypto.randomUUID() }
    }
    setSubmitting(true)
    setOrderError('')
    try {
      const order = await shopRequest('/orders', {
        method: 'POST', data: { ...orderInput, requestId: attempt.current.requestId },
      })
      setLastOrderDetails(order)
      setOrderDone(true)
      onClear()
      trackEvent('purchase_' + paymentMethod, { value: order.finalTotal, items_count: order.items.length })
      window.scrollTo({ top: 0, behavior: 'smooth' })
    } catch (error) {
      setOrderError(error.message)
    } finally {
      setSubmitting(false)
    }
  }


  const vietQrUrl = `https://img.vietqr.io/image/${BANK_INFO.bankCode}-${BANK_INFO.accountNumber}-compact2.png?amount=${lastOrderDetails?.finalTotal ?? finalTotal}&addInfo=DNS%20${encodeURIComponent(
    lastOrderDetails?.code || 'DAT HANG'
  )}&accountName=${encodeURIComponent(BANK_INFO.accountHolder)}`

  return (
    <main className="cart-page section">
      <div className="cart-page-header">
        <button className="back-btn" onClick={onBackToShop}>
          Tiếp tục chọn trà
        </button>
        <p className="eyebrow">Đỉnh Nương Sơn</p>
        <h1>{orderDone ? 'Đơn hàng' : 'Giỏ hàng'}</h1>
        <p className="cart-subtitle">
          {orderDone ? "Cảm ơn bạn đã chọn trà Đỉnh Nương Sơn." : items.length > 0
            ? `Bạn đang có ${items.reduce((a, b) => a + b.qty, 0)} sản phẩm trà trong giỏ hàng`
            : 'Giỏ hàng của bạn đang trống'}
        </p>
      </div>

      {!staticPages && <section className="cart-tracking" id="cart-tracking" aria-labelledby="cart-tracking-title">
        <div className="cart-tracking-heading">
          <div>
            <h2 id="cart-tracking-title">Tra cứu đơn đã đặt</h2>
            <p>Dùng số điện thoại đặt hàng để xem trạng thái giao.</p>
          </div>
          <button className="btn btn-outline" type="button" aria-expanded={showTracking} aria-controls="cart-tracking-content"
            onClick={() => { window.location.hash = showTracking ? '#gio-hang' : cartTrackingHash }}>
            {showTracking ? 'Đóng tra cứu' : 'Tra cứu đơn'}
          </button>
        </div>
        <div id="cart-tracking-content" hidden={!showTracking}>
          {showTracking && <OrderTracking />}
        </div>
      </section>}

      {orderDone && lastOrderDetails ? (
        <div className="order-success-screen">
          <div className="order-success-card">
            <span className="success-icon">✓</span>
            <h2>Đã ghi nhận đơn hàng</h2>
            <p>Mã đơn <strong>{lastOrderDetails.code}</strong></p>
            <p className="success-lead">
              Cảm ơn quý khách <strong>{lastOrderDetails.info.name}</strong> đã tin tưởng lựa chọn chè
              Shan Tuyết Đỉnh Nương Sơn.
            </p>

            <div className="order-summary-box">
              <h4>Chi tiết đơn hàng:</h4>
              <ul>
                {lastOrderDetails.items.map((it) => (
                  <li key={it.id}>
                    <span>{it.name} · {it.unit} × {it.qty}</span>
                    <strong>{fmt(it.price * it.qty)}</strong>
                  </li>
                ))}
              </ul>
              <div className="summary-split-line" />
              <div className="success-row">
                <span>Phí giao hàng:</span>
                <span>{lastOrderDetails.shippingFee === 0 ? 'MIỄN PHÍ' : fmt(lastOrderDetails.shippingFee)}</span>
              </div>
              {lastOrderDetails.discount > 0 && (
                <div className="success-row"><span>Ưu đãi {lastOrderDetails.couponCode}</span><strong>−{fmt(lastOrderDetails.discount)}</strong></div>
              )}
              <div className="success-row total">
                <span>Tổng tiền cần thanh toán:</span>
                <strong>{fmt(lastOrderDetails.finalTotal)}</strong>
              </div>
            </div>

            {lastOrderDetails.method === 'bank' && (
              <div className="bank-qr-instruction">
                <h4>Quét mã QR để chuyển khoản nhanh:</h4>
                <div className="qr-container">
                  <img src={vietQrUrl} alt="VietQR Đỉnh Nương Sơn" className="vietqr-img" />
                </div>
                <div className="bank-text-details">
                  <p>Ngân hàng: <b>{BANK_INFO.bankName}</b></p>
                  <p>Số tài khoản: <b>{BANK_INFO.accountNumber}</b></p>
                  <p>Chủ tài khoản: <b>{BANK_INFO.accountHolder}</b></p>
                  <p>Nội dung CK: <b>DNS {lastOrderDetails.code}</b></p>
                </div>
              </div>
            )}

            {lastOrderDetails.method === 'cod' && (
              <div className="cod-instruction">
                <p>
                  Cửa hàng sẽ liên hệ xác nhận trước khi giao. Bạn vui lòng chuẩn bị
                  số tiền <strong>{fmt(lastOrderDetails.finalTotal)}</strong> để thanh toán tiền mặt cho
                  shipper sau khi đã đồng kiểm búp trà đúng chuẩn.
                </p>
              </div>
            )}

            <div className="success-actions">
              <a className="btn btn-primary-lg" href={cartTrackingHash} onClick={() => {
                if (window.location.hash === cartTrackingHash) document.getElementById('cart-tracking')?.scrollIntoView()
              }}>Theo dõi đơn hàng</a>
              <a
                href={`https://zalo.me/${SHOP.zalo}?text=${encodeURIComponent(
                  `Tôi vừa đặt đơn hàng tại website. Mã đơn hàng là ${lastOrderDetails.code}. Nhờ shop kiểm tra đơn giúp tôi!`
                )}`}
                target="_blank"
                rel="noreferrer"
                className="btn btn-zalo-lg"
              >
                Nhắn Zalo kèm mã đơn
              </a>
              <button
                className="btn btn-outline"
                onClick={() => {
                  setOrderDone(false)
                  onBackToShop()
                }}
              >
                Về trang chủ mua sắm
              </button>
            </div>
          </div>
        </div>
      ) : items.length === 0 ? (
        <div className="cart-empty-box">
          <h2>Giỏ hàng đang trống</h2>
          <p>Hãy khám phá bộ đôi Lục Trà và Hồng Trà Shan Tuyết cổ thụ trứ danh của chúng tôi.</p>
          <button className="btn btn-primary-lg" onClick={onBackToShop}>
            Khám phá bộ sưu tập
          </button>
        </div>
      ) : (
        <div className="cart-page-grid">
          {/* Left Column: Cart Items List */}
          <section className="cart-items-section" aria-label="Sản phẩm trong giỏ">
            <h2>Trà đã chọn</h2>
            <div className="freeship-meter">
              <div className="freeship-text">
                {isFreeShip ? (
                  <span>
                    Chúc mừng! Đơn hàng của bạn được <b>MIỄN PHÍ VẬN CHUYỂN TOÀN QUỐC</b>.
                  </span>
                ) : (
                  <span>
                    Mua thêm <strong>{fmt(neededForFreeShip)}</strong> để được <b>MIỄN PHÍ VẬN CHUYỂN</b>
                  </span>
                )}
              </div>
              <div className="meter-track">
                <div className="meter-fill" style={{ width: `${freeShipPercent}%` }} />
              </div>
            </div>

            <div className="cart-items-list">
              {items.map((i) => (
                <div key={i.id} className="cart-item-row">
                  <img src={i.image} alt={i.name} className="cart-item-img" />
                  <div className="cart-item-info">
                    <span className="cart-item-type">{i.type}</span>
                    <h3>{i.name}</h3>
                    <span className="cart-item-unit">
                      Đơn giá: <b>{fmt(i.price)}</b> / {i.unit}
                    </span>
                  </div>

                  <div className="cart-item-qty-box">
                    <button aria-label="Giảm số lượng" onClick={() => onUpdateQty(i.id, i.qty - 1)}>−</button>
                    <span>{i.qty}</span>
                    <button aria-label="Tăng số lượng" disabled={i.qty >= 99} onClick={() => onUpdateQty(i.id, i.qty + 1)}>+</button>
                  </div>

                  <div className="cart-item-subtotal">
                    <small>Thành tiền:</small>
                    <strong>{fmt(i.price * i.qty)}</strong>
                  </div>

                  <button
                    className="cart-item-del"
                    onClick={() => onUpdateQty(i.id, 0)}
                    title="Xóa khỏi giỏ"
                    aria-label={`Xóa ${i.name} ${i.unit}`}
                  >
                    ✕
                  </button>
                </div>
              ))}
            </div>

            <div className="cart-actions-bar">
              <button className="btn-outline-clear" onClick={onClear}>
                Xóa tất cả
              </button>
              <button className="btn-text-continue" onClick={onBackToShop}>
                Chọn thêm trà
              </button>
            </div>
          </section>

          {/* Right Column: Checkout Details Form with 3 Methods */}
          <div className="cart-checkout-section">
            {staticPages ? <StaticCheckout items={items} total={total} shippingFee={shippingFee} /> : <div className="checkout-card">
              <h2>Giao hàng & thanh toán</h2>

              <form className="checkout-coupon" onSubmit={applyCoupon}>
                <label htmlFor="checkout-coupon">Mã ưu đãi</label>
                <div className="checkout-coupon-fields">
                  <input id="checkout-coupon" value={couponInput} onChange={(event) => changeCoupon(event.target.value)}
                    placeholder="Nhập mã của bạn" autoComplete="off" autoCapitalize="characters" spellCheck={false}
                    maxLength={32} disabled={couponBusy || submitting} />
                  <button className="btn btn-outline" type="submit" disabled={!couponCode || couponBusy || submitting}>
                    {couponBusy ? 'Đang kiểm tra…' : couponQuote ? 'Áp dụng lại' : 'Áp dụng'}
                  </button>
                </div>
                {couponCode && (
                  <button className="checkout-coupon-clear" type="button" onClick={() => changeCoupon('')} disabled={couponBusy || submitting}>Bỏ mã</button>
                )}
                {couponError ? <p className="checkout-error" role="alert">{couponError}</p> :
                  appliedCoupon ? <p className="checkout-coupon-success" role="status">Đã áp dụng {appliedCoupon.code}.</p> :
                  couponCode && !couponBusy && <p className="form-warn">{couponQuote ? 'Giỏ hàng đã thay đổi. Áp dụng lại mã để tiếp tục.' : 'Áp dụng mã hoặc chọn Bỏ mã để đặt hàng.'}</p>}
              </form>

              <div className="checkout-summary">
                <div className="summary-row">
                  <span>Tạm tính:</span>
                  <strong>{fmt(total)}</strong>
                </div>
                <div className="summary-row">
                  <span>Phí vận chuyển:</span>
                  <span className={isFreeShip ? 'text-free' : ''}>
                    {isFreeShip ? 'MIỄN PHÍ' : fmt(shippingFee)}
                  </span>
                </div>
                {appliedCoupon && (
                  <div className="summary-row"><span>Ưu đãi {appliedCoupon.code}</span><strong className="text-free">−{fmt(appliedCoupon.discount)}</strong></div>
                )}
                <div className="summary-total">
                  <span>Tổng thanh toán:</span>
                  <strong>{fmt(finalTotal)}</strong>
                </div>
              </div>

              <div className="checkout-form">
                <label>
                  <span>Họ và tên người nhận *</span>
                  <input
                    type="text"
                    autoComplete="name"
                    placeholder="Ví dụ: Nguyễn Văn A"
                    value={info.name}
                    onChange={(e) => setInfo({ ...info, name: e.target.value })}
                  />
                </label>

                <label>
                  <span>Số điện thoại nhận hàng *</span>
                  <input
                    type="tel"
                    autoComplete="tel"
                    placeholder="Ví dụ: 0912 345 678"
                    value={info.phone}
                    onChange={(e) => setInfo({ ...info, phone: e.target.value })}
                  />
                </label>

                <label>
                  <span>Địa chỉ giao hàng chi tiết *</span>
                  <input
                    type="text"
                    autoComplete="street-address"
                    placeholder="Số nhà, ngõ/đường, Phường/Xã, Quận/Huyện, Tỉnh/TP"
                    value={info.address}
                    onChange={(e) => setInfo({ ...info, address: e.target.value })}
                  />
                </label>

                <label>
                  <span>Ghi chú đơn hàng</span>
                  <textarea
                    rows="2"
                    placeholder="Ví dụ: Giao giờ hành chính, đóng gói quà biếu..."
                    value={info.note}
                    onChange={(e) => setInfo({ ...info, note: e.target.value })}
                  />
                </label>

                {/* 3 PHƯƠNG THỨC THANH TOÁN */}
                <fieldset className="order-methods">
                  <legend className="method-label">Phương thức thanh toán</legend>
                  <div className="payment-options-grid">
                    {/* 1. Ship COD */}
                    <label className={`payment-option-card ${paymentMethod === 'cod' ? 'active' : ''}`}>
                      <input
                        type="radio"
                        name="payment"
                        id="pay-cod"
                        checked={paymentMethod === 'cod'}
                        onChange={() => setPaymentMethod('cod')}
                      />
                      <span>
                        <strong>Ship COD (Thanh toán khi nhận hàng)</strong>
                        <small>Mở gói hàng đồng kiểm kỹ càng trước khi trả tiền mặt</small>
                      </span>
                    </label>

                    {/* 2. Thanh toán Chuyển khoản QR */}
                    <label className={`payment-option-card ${paymentMethod === 'bank' ? 'active' : ''}`}>
                      <input
                        type="radio"
                        name="payment"
                        id="pay-bank"
                        checked={paymentMethod === 'bank'}
                        onChange={() => setPaymentMethod('bank')}
                      />
                      <span>
                        <strong>Chuyển khoản ngân hàng (Quét mã QR)</strong>
                        <small>Mã VietQR tự động điền sẵn số tiền qua app ngân hàng</small>
                      </span>
                    </label>

                    {/* 3. Đặt hàng qua Zalo */}
                    <label className={`payment-option-card ${paymentMethod === 'zalo' ? 'active' : ''}`}>
                      <input
                        type="radio"
                        name="payment"
                        id="pay-zalo"
                        checked={paymentMethod === 'zalo'}
                        onChange={() => setPaymentMethod('zalo')}
                      />
                      <span>
                        <strong>Đặt hàng qua Zalo</strong>
                        <small>Gửi đơn trực tiếp và được tư vấn 1-1 tận tình</small>
                      </span>
                    </label>
                  </div>
                </fieldset>

                {/* Nút hành động */}
                {paymentMethod === 'cod' && (
                  <button
                    className="btn btn-primary-lg w-full"
                    disabled={!canPlaceOrder}
                    onClick={handleCompleteOrder}
                  >
                    Xác nhận đặt hàng Ship COD ({fmt(finalTotal)})
                  </button>
                )}

                {paymentMethod === 'bank' && (
                  <button
                    className="btn btn-primary-lg w-full"
                    disabled={!canPlaceOrder}
                    onClick={handleCompleteOrder}
                  >
                    Đặt hàng và nhận mã QR ({fmt(finalTotal)})
                  </button>
                )}

                {paymentMethod === 'zalo' && (
                  <button
                    className="btn btn-zalo-lg w-full"
                    disabled={!canPlaceOrder}
                    onClick={handleCompleteOrder}
                  >
                    Lưu đơn để liên hệ qua Zalo ({fmt(finalTotal)})
                  </button>
                )}

                {submitting && <p role="status">Đang lưu đơn hàng…</p>}
                {orderError && <p className="checkout-error" role="alert">{orderError}</p>}
                {!isValid && (
                  <small className="form-warn">
                    * Vui lòng điền đủ Họ tên, Số điện thoại và Địa chỉ để hoàn tất đặt hàng.
                  </small>
                )}
              </div>
            </div>}
          </div>
        </div>
      )}
    </main>
  )
}

function FAQSection() {
  const [activeCategory, setActiveCategory] = useState('Tất cả')
  const [openIdx, setOpenIdx] = useState(0)

  const categories = useMemo(() => {
    return ['Tất cả', ...new Set(FAQS.map((f) => f.category))]
  }, [])

  const displayedFaqs = useMemo(() => {
    if (activeCategory === 'Tất cả') return FAQS
    return FAQS.filter((f) => f.category === activeCategory)
  }, [activeCategory])

  return (
    <section id="faq" className="section faq-pro-section">
      <div className="section-header">
        <p className="eyebrow">Giải đáp thắc mắc</p>
        <h2>Câu Hỏi Thường Gặp</h2>
        <p className="section-sub">
          Tất cả thông tin minh bạch về nguồn gốc, quy trình sao chảo thủ công, phương thức vận
          chuyển và bảo quản chè Shan Tuyết Tà Xùa.
        </p>
      </div>

      <div className="faq-pro-layout">
        {/* Cột trái: Khung hỗ trợ trực tiếp & Danh mục */}
        <div className="faq-pro-sidebar">
          <div className="faq-filter-pills">
            <span className="faq-filter-title">Chủ đề câu hỏi:</span>
            {categories.map((cat) => (
              <button
                key={cat}
                className={`faq-pill-btn ${activeCategory === cat ? 'active' : ''}`}
                onClick={() => {
                  setActiveCategory(cat)
                  setOpenIdx(0)
                }}
              >
                {cat}
              </button>
            ))}
          </div>

          <div className="faq-support-box">
            <h4>Bạn vẫn còn thắc mắc?</h4>
            <p>
              Đội ngũ trà nhân Đỉnh Nương Sơn luôn túc trực để giải đáp mọi câu hỏi và tư vấn gu trà
              phù hợp nhất với bạn.
            </p>
            <div className="faq-support-actions">
              <a href={`tel:${SHOP.phone}`} className="btn btn-sm btn-primary-lg">
                Gọi {SHOP.hotlineDisplay}
              </a>
              <a
                href={`https://zalo.me/${SHOP.zalo}`}
                target="_blank"
                rel="noreferrer"
                className="btn btn-sm btn-zalo-lg"
              >
                Chat Zalo tư vấn
              </a>
            </div>
          </div>
        </div>

        {/* Cột phải: Accordion chuyên nghiệp */}
        <div className="faq-pro-accordion">
          {displayedFaqs.map((item, idx) => {
            const isOpen = openIdx === idx
            return (
              <div key={idx} className={`faq-pro-item ${isOpen ? 'active' : ''}`}>
                <button
                  className="faq-pro-question"
                  onClick={() => setOpenIdx(isOpen ? null : idx)}
                  aria-expanded={isOpen}
                >
                  <span className="faq-q-category">{item.category}</span>
                  <span className="faq-q-row">
                    <span className="faq-q-text">{item.q}</span>
                    <span className="faq-chevron">{isOpen ? '▲' : '▼'}</span>
                  </span>
                </button>
                {isOpen && (
                  <div className="faq-pro-answer">
                    <p>{staticPages && item.aPages ? item.aPages : item.a}</p>
                  </div>
                )}
              </div>
            )
          })}
        </div>
      </div>
    </section>
  )
}

function FullPageContactView({ onBackToHome }) {
  const [contactForm, setContactForm] = useState({ name: '', phone: '', channel: 'zalo', message: '' })
  const [submitted, setSubmitted] = useState(false)

  const handleSubmit = (e) => {
    e.preventDefault()
    if (!contactForm.name || !contactForm.phone) {
      alert('Vui lòng nhập Họ tên và Số điện thoại để Đỉnh Nương Sơn liên hệ lại.')
      return
    }
    trackEvent('contact_form_submit', contactForm)
    setSubmitted(true)
  }

  return (
    <div className="contact-page">
      <div className="contact-page-header">
        <button className="back-btn" onClick={onBackToHome}>
          ← Quay lại trang chủ
        </button>
        <p className="eyebrow">Kết nối trà hữu</p>
        <h1>Liên Hệ Với Đỉnh Nương Sơn</h1>
        <p className="contact-subtitle">
          Quý khách có thể kết nối ngay qua Facebook, Gọi điện trực tiếp hoặc nhắn tin Zalo.
        </p>
      </div>

      <div className="contact-page-container">
        {/* 3 Kênh kết nối chính */}
        <div className="contact-channels-grid mb-8">
          {/* FB */}
          <div className="channel-card fb-card">
            <div className="channel-icon-wrap fb-icon"><span>f</span></div>
            <span className="channel-badge">Facebook</span>
            <h3>{SHOP.facebookName}</h3>
            <p className="channel-desc">Nhắn tin Messenger để nhận tư vấn và xem video nương chè Tà Xùa.</p>
            <a href={SHOP.facebook} target="_blank" rel="noreferrer" className="btn channel-btn fb-btn">
              Mở trang Facebook →
            </a>
          </div>

          {/* SĐT */}
          <div className="channel-card phone-card">
            <div className="channel-icon-wrap phone-icon"><span>📞</span></div>
            <span className="channel-badge hotline-badge">Hotline</span>
            <h3>{SHOP.hotlineDisplay}</h3>
            <p className="channel-desc">Gọi để hỏi về sản phẩm hoặc đặt hàng số lượng lớn.</p>
            <a href={`tel:${SHOP.phone}`} className="btn channel-btn phone-btn">
              Gọi điện thoại trực tiếp →
            </a>
          </div>

          {/* ZALO */}
          <div className="channel-card zalo-card">
            <div className="channel-icon-wrap zalo-icon"><span>Zalo</span></div>
            <span className="channel-badge zalo-badge">Zalo Chat</span>
            <h3>Zalo: {SHOP.hotlineDisplay}</h3>
            <p className="channel-desc">Tư vấn chọn vị Lục Trà hay Hồng Trà nhanh chóng và thuận tiện nhất.</p>
            <a href={`https://zalo.me/${SHOP.zalo}`} target="_blank" rel="noreferrer" className="btn channel-btn zalo-btn">
              Mở khung chat Zalo →
            </a>
          </div>
        </div>

        {/* Form gửi yêu cầu tư vấn */}
        <div className={staticPages ? 'contact-split-section contact-direct' : 'contact-split-section'}>
          {!staticPages && <div className="contact-form-box">
            <h3>Đăng ký nhận cuộc gọi tư vấn miễn phí</h3>
            <p>
              Nếu bạn muốn nhân viên Đỉnh Nương Sơn chủ động gọi lại tư vấn chi tiết về Lục Trà hay
              Hồng Trà, hãy để lại thông tin:
            </p>

            {submitted ? (
              <div className="form-success-box">
                <span className="success-icon">✓</span>
                <h4>Đã ghi nhận thông tin thành công!</h4>
                <p>
                  Chuyên viên trà của Đỉnh Nương Sơn sẽ liên hệ tới số <strong>{contactForm.phone}</strong> trong
                  ít phút nữa.
                </p>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="c-form">
                <label>
                  <span>Họ và tên quý khách *</span>
                  <input
                    type="text"
                    required
                    placeholder="Ví dụ: Nguyễn Văn A"
                    value={contactForm.name}
                    onChange={(e) => setContactForm({ ...contactForm, name: e.target.value })}
                  />
                </label>

                <label>
                  <span>Số điện thoại nhận cuộc gọi *</span>
                  <input
                    type="tel"
                    required
                    placeholder="Ví dụ: 0912 345 678"
                    value={contactForm.phone}
                    onChange={(e) => setContactForm({ ...contactForm, phone: e.target.value })}
                  />
                </label>

                <label>
                  <span>Kênh muốn Đỉnh Nương Sơn liên hệ:</span>
                  <select
                    value={contactForm.channel}
                    onChange={(e) => setContactForm({ ...contactForm, channel: e.target.value })}
                    className="c-select"
                  >
                    <option value="phone">Gọi điện thoại trực tiếp</option>
                    <option value="zalo">Nhắn tin qua Zalo</option>
                    <option value="facebook">Nhắn tin qua Facebook</option>
                  </select>
                </label>

                <label>
                  <span>Nội dung cần tư vấn (Lục Trà hoặc Hồng Trà)</span>
                  <textarea
                    rows="3"
                    placeholder="Ví dụ: Tôi muốn tư vấn Lục Trà Cổ Thụ 200g và Hồng Trà 100g..."
                    value={contactForm.message}
                    onChange={(e) => setContactForm({ ...contactForm, message: e.target.value })}
                  />
                </label>

                <button type="submit" className="btn btn-primary-lg">
                  Gửi yêu cầu tư vấn ngay
                </button>
              </form>
            )}
          </div>}

          <div className="contact-guide-box">
            <h3>Địa Chỉ Nương Chè & Xưởng Sao</h3>
            <p className="guide-location-lead">
              <strong>{SHOP.address}</strong>
            </p>
            <div className="guide-cta-call">
              <span>Cần trợ giúp chỉ đường?</span>
              <a href={`tel:${SHOP.phone}`} className="btn btn-sm">
                Gọi: {SHOP.hotlineDisplay}
              </a>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

function BlogSection() {
  return (
    <section id="van-hoa-tra" className="section blog-section">
      <div className="section-header tea-section-banner" data-reveal="">
        <p className="eyebrow">Văn hóa trà</p>
        <h2>Đọc về trà Tà Xùa</h2>
        <p className="section-sub">Những bài viết về cây chè cổ thụ và nghề làm trà tại Tà Xùa.</p>
      </div>
      <div className="blog-grid">
        {PRESS_ARTICLES.map((article) => (
          <article key={article.url} className="blog-card" data-reveal="">
            <div className="blog-content">
              <div className="blog-meta-row">
                <strong>{article.publisher}</strong>
                <time dateTime={article.date}>{article.displayDate}</time>
              </div>
              <h3>{article.title}</h3>
              <p>{article.summary}</p>
              <div className="blog-card-actions">
                <a className="blog-read-btn" href={article.url} target="_blank" rel="noreferrer"
                  aria-label={`Đọc bài gốc: ${article.title} (${article.publisher})`}>
                  Đọc bài gốc
                </a>
              </div>
            </div>
          </article>
        ))}
      </div>
    </section>
  )
}


function Home({ products, onQuickAdd }) {
  const comparison = TEA_COMPARISON.items.filter((item) => products.some(({ id }) => id === item.id))
  return (
    <main className="storefront-home">
      <Hero />
      <div className="provenance" aria-label="Nguồn gốc và cách thu hái">
        <div className="shell provenance-inner">
          <span>Chè Shan Tuyết cổ thụ</span>
          <span>Thu hái thủ công</span>
          <span>Xuất xứ Tà Xùa</span>
        </div>
      </div>

      <div className="tea-band-collection">
        <section id="san-pham" className="section collection">
          <div className="section-header tea-section-banner">
            <p className="eyebrow">Bộ sưu tập Shan Tuyết</p>
            <h2>Một vùng chè, <em>hai phong vị</em></h2>
            <p className="section-sub">Hai cách chế biến búp chè Shan Tuyết Tà Xùa, hai vị trà riêng.</p>
          </div>
          {products.length === 0 && <p className="section-sub">Cửa hàng đang cập nhật bộ sưu tập.</p>}
          <div className="grid-two-products">
            {products.map((product) => <ProductCard key={product.id} p={product} onAdd={onQuickAdd} />)}
          </div>
          {comparison.length === 2 && (
            <details className="tea-compare-section" id="so-sanh">
              <summary>So sánh hương vị Lục Trà và Hồng Trà</summary>
              <div className="compare-grid">
                {comparison.map((item) => (
                  <div className="compare-card" key={item.id}>
                    <h3>{products.find(({ id }) => id === item.id).name}</h3>
                    <dl>
                      <dt>Cánh trà khô</dt><dd>{item.dryLeaf}</dd>
                      <dt>Sắc nước</dt><dd>{item.waterColor}</dd>
                      <dt>Hương thơm</dt><dd>{item.aroma}</dd>
                      <dt>Vị trà</dt><dd>{item.flavor}</dd>
                      <dt>Chế biến</dt><dd>{item.process}</dd>
                      <dt>Gu trà phù hợp</dt><dd>{item.target}</dd>
                    </dl>
                    <a href={`#san-pham/${item.id}`}>Xem chi tiết</a>
                  </div>
                ))}
              </div>
            </details>
          )}
        </section>
      </div>

      <section className="story" id="cau-chuyen">
        <div className="story-inner shell">
          <img src="./images/product-co-thu.jpg" alt="Búp chè Shan Tuyết trên mẹt tre" loading="lazy" />
          <div className="story-text" data-reveal="">
            <p className="eyebrow">Câu chuyện di sản</p>
            <h2>Từ đỉnh mây <em>Tà Xùa</em> đến chén trà</h2>
            <p>Ở Tà Xùa, Sơn La, chè Shan Tuyết cổ thụ mọc trên các sườn núi quanh Bản Bẹ ở độ cao khoảng 1.500–2.000 m. Búp và lá non có lớp lông tơ trắng bạc, tạo nên tên gọi Shan Tuyết.</p>
            <p>Người Mông hái tay từng búp theo chuẩn một tôm, một hoặc hai lá. Cùng từ nguồn búp ấy, Lục Trà được diệt men để giữ hương tươi, còn Hồng Trà được ủ oxy hóa để tạo sắc đỏ hổ phách và hương mật ong rừng.</p>
            <a className="hero-link" href="#van-hoa-tra">Đọc về vùng chè</a>
          </div>
        </div>
      </section>

      <div className="tea-band-journal"><BlogSection /></div>
      <div className="tea-band-faq"><FAQSection /></div>
    </main>
  )
}

function Footer({ products }) {
  return (
    <footer className="footer" id="lien-he-footer">
      <div className="shell">
        <div className="footer-grid">
          <div className="footer-brand">
            <Brand />
            <p>Trà Shan Tuyết cổ thụ từ Tà Xùa.</p>
          </div>
          <div>
            <h2>Bộ sưu tập</h2>
            {products.map((product) => (
              <a key={product.id} href={`#san-pham/${product.id}`}>{product.name}</a>
            ))}
          </div>
          <div>
            <h2>Khám phá</h2>
            <a href="#cau-chuyen">Di sản Tà Xùa</a>
            <a href="#van-hoa-tra">Văn hóa trà</a>
            <a href="#faq">Hỏi đáp</a>
          </div>
          <div>
            <h2>Liên hệ</h2>
            <a href={`tel:${SHOP.phone}`}>{SHOP.hotlineDisplay}</a>
            <a href={zaloUrl} target="_blank" rel="noreferrer" onClick={() => trackEvent('fab_zalo_click')}>Nhắn qua Zalo</a>
            <a href={SHOP.facebook} target="_blank" rel="noreferrer">Facebook</a>
            <a href="#lien-he">Địa chỉ & tư vấn</a>
          </div>
        </div>
        <div className="footer-bottom">
          <small>© {currentYear} {SHOP.name}</small>
          <small>{staticPages ? 'Giao hàng toàn quốc · COD và chuyển khoản' : 'Giao hàng toàn quốc · COD đồng kiểm · VietQR'}</small>
        </div>
      </div>
    </footer>
  )
}

export default function App() {
  const { cart, add, set, clear } = useCart()
  const { toasts, push: pushToast } = useToast()
  const [hash, setHash] = useState(() => window.location.hash)
  const [catalog, setCatalog] = useState(staticPages ? { products: PRODUCTS, error: '' } : null)
  const previewId = staticPages ? null : new URLSearchParams(window.location.search).get('preview')
  const loadingCatalog = !catalog
  const products = catalog?.products || PRODUCTS
  const count = products.reduce((sum, item) => sum + item.variants.reduce(
    (quantity, variant) => quantity + (cart[cartLineId(item.id, variant)] || 0), 0
  ), 0)
  const product = previewId ? catalog?.products?.[0] : products.find(({ id }) => hash === '#san-pham/' + id)
  const productId = product?.id
  const unavailableProduct = !loadingCatalog && !product && hash.startsWith('#san-pham/')
  const trackingPath = hash === cartTrackingHash || /^#theo-doi-don(?:\/DNS-[0-9A-F]{12})?$/i.test(hash)
  const showTracking = !staticPages && trackingPath
  const isCart = hash === '#gio-hang' || trackingPath
  const isContact = hash === '#lien-he'

  useEffect(() => {
    if (staticPages) return
    let active = true
    let request
    const load = () => {
      request?.abort()
      const controller = new AbortController()
      request = controller
      let endpoint = '/products'
      if (previewId) endpoint = '/admin/products/' + encodeURIComponent(previewId)
      shopRequest(endpoint, { signal: controller.signal }).then((result) => {
        if (active) setCatalog({ products: previewId ? [result] : result, error: '' })
      }).catch((error) => {
        if (active && !controller.signal.aborted) {
          setCatalog((previous) => ({
            products: previewId ? [] : (previous?.products || PRODUCTS),
            error: previewId ? error.message : 'Chưa kết nối được danh mục trực tuyến. Vui lòng tải lại trước khi đặt hàng.',
          }))
        }
      })
    }
    load()
    if (!previewId) window.addEventListener('focus', load)
    return () => {
      active = false
      request?.abort()
      window.removeEventListener('focus', load)
    }
  }, [previewId])


  useEffect(() => {
    const synchronize = () => setHash(window.location.hash)
    window.addEventListener('hashchange', synchronize)
    return () => window.removeEventListener('hashchange', synchronize)
  }, [])

  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      const anchor = document.getElementById(showTracking ? 'cart-tracking' : hash.slice(1))
      if (anchor && (showTracking || (!productId && !isCart && !isContact && hash !== '#top'))) {
        if (anchor instanceof HTMLDetailsElement) anchor.open = true
        anchor.scrollIntoView()
      } else {
        window.scrollTo(0, 0)
      }
    })
    return () => cancelAnimationFrame(frame)
  }, [hash, productId, isCart, isContact, showTracking, loadingCatalog])

  useEffect(() => {
    if (typeof IntersectionObserver !== 'function') return
    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue
        entry.target.setAttribute('data-reveal', 'visible')
        observer.unobserve(entry.target)
      }
    }, { threshold: 0.18 })

    document.querySelectorAll('[data-reveal=""]').forEach((element) => observer.observe(element))
    return () => observer.disconnect()
  }, [productId, isCart, isContact, catalog])


  const backToShop = () => { window.location.hash = '#san-pham' }
  const handleQuickAdd = (id) => {
    const item = products.find((entry) => entry.id === id)
    add(cartLineId(id, item.variants[0]))
    pushToast(`Đã thêm ${item.name} vào giỏ hàng`)
    trackEvent('add_to_cart', { id, name: item.name })
  }

  const handleDetailAdd = (id, qty, name, variant) => {
    add(cartLineId(id, variant), qty)
    pushToast(`Đã thêm ${qty} × ${name} (${variant.weight}) vào giỏ hàng`)
    trackEvent('add_to_cart', { id, name, variant: variant.weight, qty })
  }

  if (previewId) {
    return (
      <>
        <div className="draft-preview-bar">Xem trước bản nháp <a href="/admin">Về trang quản trị</a></div>
        {product ? <ProductDetailView key={product.id} product={product} preview /> :
          <main className="section" role={catalog?.error ? 'alert' : 'status'}>{catalog?.error || 'Đang tải bản nháp…'}</main>}
      </>
    )
  }

  return (
    <div className="storefront">
      <Header count={count} hash={hash} />
      <div className="storefront-content">
        {catalog?.error && <p className="shell store-notice" role="status">{catalog.error}</p>}
        {loadingCatalog ? <main className="section" role="status">Đang tải bộ sưu tập…</main> :
          product ? <ProductDetailView key={product.id} product={product} products={products} onAddToCart={handleDetailAdd} /> :
          unavailableProduct ? <main className="section">
            <h1>Sản phẩm hiện không có trong bộ sưu tập</h1>
            <p><a href="#san-pham">Xem các sản phẩm đang bán</a></p>
          </main> :
          isCart ? <FullPageCartView cart={cart} products={products} onUpdateQty={set} onClear={clear} onBackToShop={backToShop} showTracking={showTracking} /> :
          isContact ? <FullPageContactView onBackToHome={() => { window.location.hash = '#top' }} /> :
          <Home products={products} onQuickAdd={handleQuickAdd} />}
      </div>
      <QuickContact />
      <Footer products={catalog ? products : []} />
      <ToastContainer toasts={toasts} />
    </div>
  )
}

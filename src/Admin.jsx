
import { useEffect, useState } from 'react'
import { SHOP, fmt } from './data'
import { ProductEditor, ProductPicker } from './AdminProducts'
import AdminCoupons from './AdminCoupons'
import { ORDER_STATUSES, PAYMENT_LABELS } from './shop'
import { shopRequest } from './shopApi'
import './admin.css'

const orderDate = new Intl.DateTimeFormat('vi-VN', {
  dateStyle: 'short', timeStyle: 'short', timeZone: 'Asia/Ho_Chi_Minh',
})

function AdminHeader({ onLogout }) {
  return (
    <header className="admin-header">
      <div className="shell">
        <a className="brand-logo" href="/admin"><img src={SHOP.logo} alt="" width="40" height="40" /><strong>{SHOP.name}</strong></a>
        <div className="admin-header-actions">
          <a className="btn btn-outline" href="/">Cửa hàng</a>
          {onLogout && <button className="btn" type="button" onClick={onLogout}>Đăng xuất</button>}
        </div>
      </div>
    </header>
  )
}

function Login({ needsSetup, onSignedIn }) {
  const [code, setCode] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const submit = async (event) => {
    event.preventDefault()
    setBusy(true)
    setError('')
    try {
      const session = await shopRequest(needsSetup ? '/admin/setup' : '/admin/login', {
        method: 'POST', data: needsSetup ? { code, password } : { password },
      })
      onSignedIn(session)
    } catch (failure) {
      setError(failure.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <main className="admin-login shell">
      <form className="admin-panel admin-stack" onSubmit={submit}>
        <p className="eyebrow">Quản trị cửa hàng</p>
        <h1>{needsSetup ? 'Thiết lập tài khoản' : 'Đăng nhập'}</h1>
        {needsSetup && (
          <>
            <p className="admin-muted">Mở tệp <code>.local-store/setup-code.txt</code> trong thư mục dự án và nhập mã thiết lập một lần.</p>
            <label>Mã thiết lập<input value={code} onChange={(event) => setCode(event.target.value)} autoComplete="off" maxLength="64" required /></label>
          </>
        )}
        <label>{needsSetup ? 'Mật khẩu mới (ít nhất 12 ký tự)' : 'Mật khẩu'}
          <input type="password" value={password} onChange={(event) => setPassword(event.target.value)}
            autoComplete={needsSetup ? 'new-password' : 'current-password'} minLength={needsSetup ? 12 : undefined} maxLength="128" required />
        </label>
        {error && <p className="admin-error" role="alert">{error}</p>}
        <button className="btn" disabled={busy}>{busy ? 'Đang xử lý…' : needsSetup ? 'Tạo mật khẩu và đăng nhập' : 'Đăng nhập'}</button>
      </form>
    </main>
  )
}

function OrderCard({ order, onSaved, onError }) {
  const [status, setStatus] = useState(order.status)
  const [paid, setPaid] = useState(Boolean(order.paid))
  const [busy, setBusy] = useState(false)

  const save = async (event) => {
    event.preventDefault()
    setBusy(true)
    onError('')
    try {
      const changed = await shopRequest('/admin/orders/' + order.code, { method: 'PUT', data: { status, paid } })
      onSaved(changed)
    } catch (error) {
      onError(error.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <details className="admin-order">
      <summary>
        <div>
          <strong>{order.code}</strong>
          <small>{orderDate.format(new Date(order.createdAt))} · {PAYMENT_LABELS[order.method]}{order.paid && " · Đã thanh toán"}</small>
        </div>
        <span>{order.info.name}</span>
        <strong>{fmt(order.finalTotal)}</strong>
        <span className="admin-state" data-status={order.status}>{ORDER_STATUSES[order.status]}</span>
      </summary>
      <div className="admin-order-details">
        <div>
          <h3>Người nhận</h3>
          <p>{order.info.name} · <a href={'tel:' + order.info.phone}>{order.info.phone}</a></p>
          <p>{order.info.address}</p>
          {order.info.note && <p>Ghi chú: {order.info.note}</p>}
        </div>
        <div>
          <h3>Sản phẩm</h3>
          <ul>
            {order.items.map((item) => <li key={item.id}><span>{item.name} · {item.unit} × {item.qty}</span><strong>{fmt(item.price * item.qty)}</strong></li>)}
            <li><span>Vận chuyển</span><strong>{order.shippingFee ? fmt(order.shippingFee) : 'Miễn phí'}</strong></li>
            {order.discount > 0 && <li><span>Ưu đãi {order.couponCode}</span><strong>−{fmt(order.discount)}</strong></li>}
            <li><span>Tổng tiền</span><strong>{fmt(order.finalTotal)}</strong></li>
          </ul>
        </div>
        <form className="admin-order-form" onSubmit={save}>
          <label>Trạng thái đơn
            <select value={status} onChange={(event) => setStatus(event.target.value)}>
              {Object.entries(ORDER_STATUSES).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
            </select>
          </label>
          <label className="admin-checkbox"><input type="checkbox" checked={paid} onChange={(event) => setPaid(event.target.checked)} />Đã nhận thanh toán</label>
          <button className="btn" disabled={busy}>{busy ? 'Đang lưu…' : 'Lưu trạng thái'}</button>
        </form>
      </div>
    </details>
  )
}

function OrdersPanel({ orders, onSaved, onError, onRefresh, loading }) {
  const [filter, setFilter] = useState('all')
  const [query, setQuery] = useState('')
  const needle = query.trim().toLocaleLowerCase('vi')
  const filtered = orders.filter((order) => (filter === 'all' || order.status === filter) &&
    (!needle || [order.code, order.info.name, order.info.phone].some((value) => value.toLocaleLowerCase('vi').includes(needle))))

  return (
    <section className="admin-panel">
      <div className="admin-panel-heading">
        <div><h2>Đơn hàng</h2><p className="admin-muted">{orders.length} đơn · {orders.filter((order) => order.status === 'new').length} đơn mới</p></div>
        <button type="button" className="btn btn-outline" onClick={onRefresh} disabled={loading}>{loading ? 'Đang tải…' : 'Làm mới'}</button>
      </div>
      <div className="admin-fields admin-order-filters">
        <label>Tìm theo mã đơn, tên hoặc số điện thoại<input type="search" value={query} onChange={(event) => setQuery(event.target.value)} /></label>
        <label>Lọc trạng thái
          <select value={filter} onChange={(event) => setFilter(event.target.value)}>
            <option value="all">Tất cả trạng thái</option>
            {Object.entries(ORDER_STATUSES).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
          </select>
        </label>
      </div>
      <div className="admin-stack">
        {filtered.length === 0 && <p className="admin-muted">{orders.length ? 'Không tìm thấy đơn phù hợp.' : 'Chưa có đơn hàng.'}</p>}
        {filtered.map((order) => <OrderCard key={order.code} order={order} onSaved={onSaved} onError={onError} />)}
      </div>
    </section>
  )
}

function Dashboard({ onLogout }) {
  const [tab, setTab] = useState('products')
  const [products, setProducts] = useState([])
  const [selected, setSelected] = useState('')
  const [orders, setOrders] = useState([])
  const [loaded, setLoaded] = useState(false)
  const [loadingOrders, setLoadingOrders] = useState(false)
  const [notice, setNotice] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    const controller = new AbortController()
    const options = { signal: controller.signal }
    Promise.all([shopRequest('/admin/products', options), shopRequest('/admin/orders', options)])
      .then(([catalog, records]) => {
        setProducts(catalog)
        setSelected(catalog[0]?.id || 'new')
        setOrders(records)
        setLoaded(true)
      })
      .catch((failure) => {
        if (!controller.signal.aborted) setError(failure.message)
      })
    return () => controller.abort()
  }, [])

  const rememberProduct = (saved) => {
    setProducts((previous) => previous.some(({ id }) => id === saved.id)
      ? previous.map((product) => product.id === saved.id ? saved : product)
      : [...previous, saved])
    setSelected(saved.id)
  }

  const rememberOrder = (saved) => {
    setOrders((previous) => previous.map((order) => order.code === saved.code ? saved : order))
    setNotice('Đã cập nhật đơn ' + saved.code + '.')
  }

  const refreshOrders = async () => {
    setLoadingOrders(true)
    setError('')
    try {
      setOrders(await shopRequest('/admin/orders'))
    } catch (failure) {
      setError(failure.message)
    } finally {
      setLoadingOrders(false)
    }
  }

  const selectTab = (next) => {
    setTab(next)
    setNotice('')
    setError('')
    if (next === 'orders') refreshOrders()
  }

  return (
    <>
      <AdminHeader onLogout={onLogout} />
      <main className="admin-dashboard shell">
        <div className="admin-title">
          <p className="eyebrow">Đỉnh Nương Sơn</p>
          <h1>Quản trị cửa hàng</h1>
        </div>
        <nav className="admin-tabs" aria-label="Mục quản trị">
          <button type="button" aria-pressed={tab === 'products'} onClick={() => selectTab('products')}>Sản phẩm & ảnh</button>
          <button type="button" aria-pressed={tab === 'orders'} onClick={() => selectTab('orders')}>Đơn hàng</button>
          <button type="button" aria-pressed={tab === 'coupons'} onClick={() => selectTab('coupons')}>Mã ưu đãi</button>
        </nav>
        {notice && <p className="admin-notice" role="status">{notice}</p>}
        {error && <p className="admin-error" role="alert">{error}</p>}
        {!loaded && !error && <p role="status">Đang tải dữ liệu cửa hàng…</p>}
        {loaded && tab === 'products' && (
          <div className="admin-product-layout">
            <ProductPicker products={products} selected={selected} onSelect={(id) => {
              setNotice('')
              setError('')
              setSelected(id)
            }} />
            <ProductEditor key={selected} product={products.find(({ id }) => id === selected)}
              onSaved={rememberProduct} onNotice={setNotice} onError={setError} />
          </div>
        )}
        {loaded && tab === 'orders' && <OrdersPanel orders={orders} onSaved={rememberOrder}
          onError={setError} onRefresh={refreshOrders} loading={loadingOrders} />}
        {loaded && tab === 'coupons' && <AdminCoupons />}
      </main>
    </>
  )
}

export default function Admin() {
  const [session, setSession] = useState(null)
  const [error, setError] = useState('')
  useEffect(() => {
    const controller = new AbortController()
    shopRequest('/admin/session', { signal: controller.signal })
      .then(setSession)
      .catch((failure) => { if (!controller.signal.aborted) setError(failure.message) })
    return () => controller.abort()
  }, [])

  const logout = async () => {
    try {
      await shopRequest('/admin/logout', { method: 'POST' })
      setSession({ authorized: false, needsSetup: false })
    } catch (failure) {
      setError(failure.message)
    }
  }

  if (session?.authorized) {
    return <div className="admin-site">{error && <p className="admin-error" role="alert">{error}</p>}<Dashboard onLogout={logout} /></div>
  }

  return (
    <div className="admin-site">
      <AdminHeader />
      {session ? <Login needsSetup={session.needsSetup} onSignedIn={setSession} /> :
        <main className="admin-login shell"><p role={error ? 'alert' : 'status'}>{error || 'Đang tải khu quản trị…'}</p></main>}
    </div>
  )
}

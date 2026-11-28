import { useEffect, useRef, useState } from 'react'
import { SHOP } from './data'
import { normalizeOrderPhone, ORDER_STATUSES } from './shop'
import { shopRequest } from './shopApi'
import './order-tracking.css'

const deliveryLabels = { ...ORDER_STATUSES, new: 'Đã nhận đơn', completed: 'Đã giao' }

export default function OrderTracking() {
  const [phone, setPhone] = useState('')
  const [orders, setOrders] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const activeRequest = useRef(null)
  const output = useRef(null)

  useEffect(() => () => activeRequest.current?.abort(), [])
  useEffect(() => {
    if (orders && window.matchMedia('(max-width: 760px)').matches) {
      output.current?.scrollIntoView({ block: 'nearest' })
    }
  }, [orders])

  async function lookup(event) {
    event.preventDefault()
    if (activeRequest.current) return
    if (!normalizeOrderPhone(phone)) {
      setError('Vui lòng nhập số điện thoại hợp lệ.')
      return
    }

    const controller = new AbortController()
    activeRequest.current = controller
    setError('')
    setLoading(true)
    try {
      setOrders(await shopRequest('/orders/track', {
        method: 'POST', data: { phone }, signal: controller.signal,
      }))
    } catch (requestError) {
      if (!controller.signal.aborted) {
        setError(requestError.status ? requestError.message : 'Chưa kết nối được. Vui lòng thử lại.')
      }
    } finally {
      activeRequest.current = null
      if (!controller.signal.aborted) setLoading(false)
    }
  }

  function changePhone(event) {
    setPhone(event.target.value)
    setOrders(null)
    setError('')
  }

  return (
    <div className="cart-tracking-body">
      <form className="cart-tracking-search" onSubmit={lookup}>
        <label htmlFor="tracking-phone">Số điện thoại đặt hàng</label>
        <div className="cart-tracking-fields">
          <input id="tracking-phone" name="phone" type="tel" autoComplete="tel" value={phone}
            onChange={changePhone} placeholder="Ví dụ 0912 345 678" maxLength={24} required disabled={loading} />
          <button className="btn" type="submit" disabled={loading}>
            {loading ? 'Đang tra cứu…' : orders?.length ? 'Cập nhật trạng thái' : 'Tra cứu'}
          </button>
        </div>
        {error && <p className="checkout-error" role="alert">{error}</p>}
      </form>

      <div className="cart-tracking-output" ref={output}>
        <p className="cart-tracking-announcement" role="status">
          {loading ? 'Đang tra cứu.' : orders?.length ? `Tìm thấy ${orders.length} đơn hàng.` : orders ? 'Chưa tìm thấy đơn hàng.' : ''}
        </p>
        {orders?.length > 0 && (
          <div className="cart-tracking-results">
            <h3>Đơn gần đây</h3>
            <ul>
              {orders.map(({ codeEnding, status }, index) => (
                <li key={`${codeEnding}-${index}`}>
                  <span>Mã đơn <strong>••••{codeEnding}</strong></span>
                  <span className="cart-tracking-status" data-status={status}>{deliveryLabels[status]}</span>
                </li>
              ))}
            </ul>
          </div>
        )}
        {orders?.length === 0 && <p className="cart-tracking-empty">Chưa tìm thấy đơn hàng. Bạn thử kiểm tra lại số đã dùng khi đặt.</p>}
      </div>

      <p className="cart-tracking-help">Cần xem chi tiết đơn? <a href={`https://zalo.me/${SHOP.zalo}`} target="_blank" rel="noreferrer">Nhắn Zalo cửa hàng</a>.</p>
    </div>
  )
}

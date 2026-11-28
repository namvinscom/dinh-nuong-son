import { useEffect, useState } from 'react'
import { fmt } from './data'
import { shopRequest } from './shopApi'

const blankCoupon = { code: '', kind: 'percent', value: '', minimum: '', active: true }

export default function AdminCoupons() {
  const [coupons, setCoupons] = useState(null)
  const [editing, setEditing] = useState('')
  const [draft, setDraft] = useState(blankCoupon)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  useEffect(() => {
    const controller = new AbortController()
    shopRequest('/admin/coupons', { signal: controller.signal }).then(setCoupons).catch((failure) => {
      if (!controller.signal.aborted) setError(failure.message)
    })
    return () => controller.abort()
  }, [])

  function selectCoupon(coupon) {
    setEditing(coupon?.code || '')
    setDraft(coupon || blankCoupon)
    setError('')
    setNotice('')
  }

  function update(event) {
    const { name, value, checked, type } = event.target
    setDraft((current) => ({ ...current, [name]: type === 'checkbox' ? checked : value }))
  }

  async function save(event) {
    event.preventDefault()
    if (saving) return
    setSaving(true)
    setError('')
    setNotice('')
    try {
      const saved = await shopRequest('/admin/coupons' + (editing ? '/' + editing : ''), {
        method: editing ? 'PUT' : 'POST', data: draft,
      })
      setCoupons((current) => [...(current || []).filter(({ code }) => code !== saved.code), saved]
        .sort((first, second) => Number(second.active) - Number(first.active) || first.code.localeCompare(second.code)))
      setEditing(saved.code)
      setDraft(saved)
      setNotice('Đã lưu mã ' + saved.code + '.')
    } catch (failure) {
      setError(failure.message)
    } finally {
      setSaving(false)
    }
  }

  return (
    <section className="admin-panel admin-coupons">
      <div className="admin-panel-heading">
        <div>
          <h2>Mã ưu đãi</h2>
          <p className="admin-muted">Mỗi đơn áp dụng một mã trên tiền sản phẩm.</p>
        </div>
        <button type="button" className="btn btn-outline" onClick={() => selectCoupon(null)} disabled={saving}>Tạo mã mới</button>
      </div>

      <div className="admin-coupon-layout">
        <form className="admin-stack" onSubmit={save}>
          <fieldset className="admin-fields" disabled={saving || coupons === null}>
            <label className="admin-span">Mã khách nhập
              <input name="code" value={draft.code} onChange={update} placeholder="Ví dụ TRA10" minLength={3} maxLength={32}
                autoCapitalize="characters" spellCheck={false} readOnly={Boolean(editing)} required />
            </label>
            <label>Loại ưu đãi
              <select name="kind" value={draft.kind} onChange={update}>
                <option value="percent">Giảm theo phần trăm</option>
                <option value="fixed">Giảm số tiền cố định</option>
              </select>
            </label>
            <label>{draft.kind === 'percent' ? 'Mức giảm (%)' : 'Mức giảm (₫)'}
              <input name="value" type="number" value={draft.value} onChange={update} min={1} max={draft.kind === 'percent' ? 99 : 100000000} step={1} required />
            </label>
            <label className="admin-span">Tiền hàng tối thiểu (₫)
              <input name="minimum" type="number" value={draft.minimum} onChange={update} min={0} max={100000000} step={1} placeholder="0" />
            </label>
            {draft.kind === 'fixed' && <p className="admin-span admin-muted">Tiền hàng phải lớn hơn số tiền giảm.</p>}
            <label className="admin-checkbox admin-span">
              <input name="active" type="checkbox" checked={draft.active} onChange={update} />Đang áp dụng
            </label>
          </fieldset>
          {error && <p className="admin-error" role="alert">{error}</p>}
          {notice && <p className="admin-notice" role="status">{notice}</p>}
          <div><button className="btn" type="submit" disabled={saving || coupons === null}>{saving ? 'Đang lưu…' : 'Lưu mã ưu đãi'}</button></div>
        </form>

        <div className="admin-coupon-list admin-stack" aria-label="Danh sách mã ưu đãi">
          {coupons === null && !error && <p className="admin-muted" role="status">Đang tải mã ưu đãi…</p>}
          {coupons?.length === 0 && <p className="admin-muted">Chưa có mã ưu đãi.</p>}
          {coupons?.map((coupon) => (
            <button key={coupon.code} className="admin-coupon-choice" type="button" onClick={() => selectCoupon(coupon)}
              aria-pressed={editing === coupon.code} disabled={saving}>
              <span>
                <strong>{coupon.code}</strong>
                <small>Giảm {coupon.kind === 'percent' ? coupon.value + '%' : fmt(coupon.value)}{coupon.minimum > 0 && ' · Từ ' + fmt(coupon.minimum)}</small>
              </span>
              <span className="admin-state" data-status={coupon.active ? 'confirmed' : 'cancelled'}>{coupon.active ? 'Đang áp dụng' : 'Đã tắt'}</span>
            </button>
          ))}
        </div>
      </div>
    </section>
  )
}

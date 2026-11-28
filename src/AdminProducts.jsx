
import { useState } from 'react'
import { shopRequest } from './shopApi'
import { productGallery } from './shop'
import { fmt } from './data'

function makeDraft(product) {
  return {
    name: product?.name || '',
    type: product?.type || 'Lục trà',
    desc: product?.desc || '',
    descLong: product?.descLong || '',
    harvest: product?.harvest || '',
    highlights: (product?.highlights || []).join('\n'),
    brewing: product?.brewing || { waterTemp: '', ratio: '', steepTime: '' },
    variants: product?.variants || [{ weight: '100g', price: '' }],
    gallery: product ? productGallery(product) : [],
  }
}

function ProductFields({ draft, setDraft }) {
  const setField = (event) => {
    const { name, value } = event.target
    setDraft((previous) => ({ ...previous, [name]: value }))
  }
  const setBrewing = (event) => {
    const { name, value } = event.target
    setDraft((previous) => ({ ...previous, brewing: { ...previous.brewing, [name]: value } }))
  }

  return (
    <>
      <div className="admin-fields">
        <label>Tên sản phẩm<input name="name" value={draft.name} onChange={setField} maxLength="110" required /></label>
        <label>Dòng trà
          <select name="type" value={draft.type} onChange={setField}>
            <option>Lục trà</option>
            <option>Hồng trà</option>
          </select>
        </label>
        <label>Vụ thu hái<input name="harvest" value={draft.harvest} onChange={setField} maxLength="70" /></label>
        <label className="admin-span">Mô tả ngắn<textarea name="desc" value={draft.desc} onChange={setField} maxLength="450" rows="2" /></label>
        <label className="admin-span">Mô tả chi tiết<textarea name="descLong" value={draft.descLong} onChange={setField} maxLength="6000" rows="5" /></label>
        <label className="admin-span">Đặc điểm nổi bật, mỗi dòng một mục<textarea name="highlights" value={draft.highlights} onChange={setField} rows="3" /></label>
      </div>
      <fieldset className="admin-fieldset">
        <legend>Cách pha trà</legend>
        <div className="admin-fields admin-fields-three">
          <label>Nhiệt độ nước<input name="waterTemp" value={draft.brewing.waterTemp} onChange={setBrewing} maxLength="80" /></label>
          <label>Tỉ lệ pha<input name="ratio" value={draft.brewing.ratio} onChange={setBrewing} maxLength="80" /></label>
          <label>Thời gian hãm<input name="steepTime" value={draft.brewing.steepTime} onChange={setBrewing} maxLength="80" /></label>
        </div>
      </fieldset>
    </>
  )
}

function VariantsEditor({ variants, onChange }) {
  const update = (index, field, value) => {
    onChange(variants.map((variant, current) => current === index ? { ...variant, [field]: value } : variant))
  }

  return (
    <fieldset className="admin-fieldset">
      <legend>Quy cách và giá</legend>
      <div className="admin-stack">
        {variants.map((variant, index) => (
          <div className="admin-variant" key={index}>
            <label>Quy cách<input value={variant.weight} onChange={(event) => update(index, 'weight', event.target.value)} maxLength="45" placeholder="200g" required /></label>
            <label>Giá bán (₫)<input type="number" value={variant.price} onChange={(event) => update(index, 'price', event.target.value)} min="1" max="100000000" step="1" required /></label>
            <label>Giá niêm yết (₫)<input type="number" value={variant.listPrice ?? ''} onChange={(event) => update(index, 'listPrice', event.target.value)} min="1" max="100000000" step="1" placeholder="Không bắt buộc" /></label>
            <button className="btn btn-outline" type="button" disabled={variants.length === 1}
              onClick={() => onChange(variants.filter((_, current) => current !== index))}
              aria-label={'Xóa quy cách ' + (variant.weight || (index + 1))}>Xóa</button>
          </div>
        ))}
      </div>
      <button className="btn btn-outline admin-add" type="button" disabled={variants.length === 12}
        onClick={() => onChange([...variants, { weight: '', price: '' }])}>Thêm quy cách</button>
    </fieldset>
  )
}

function ImagesEditor({ gallery, onChange, onUpload, uploading }) {
  const move = (from, to) => {
    const next = [...gallery]
    next.splice(to, 0, next.splice(from, 1)[0])
    onChange(next)
  }

  return (
    <fieldset className="admin-fieldset">
      <legend>Ảnh sản phẩm</legend>
      <p className="admin-muted">Ảnh đầu tiên là ảnh đại diện. Tối đa 12 ảnh JPEG, PNG hoặc WebP, 5 MB mỗi ảnh.</p>
      <label className="admin-upload">Tải ảnh từ máy
        <input type="file" multiple accept="image/jpeg,image/png,image/webp" disabled={uploading || gallery.length >= 12}
          onChange={(event) => {
            const files = [...event.target.files]
            event.target.value = ''
            onUpload(files)
          }} />
      </label>
      {gallery.length > 0 && (
        <div className="admin-images">
          {gallery.map((image, index) => (
            <div className="admin-image" key={image.src}>
              <img src={image.src} alt={image.alt || ''} />
              <div className="admin-image-editor">
                {index === 0 && <strong>Ảnh đại diện</strong>}
                <label>Mô tả ảnh<input value={image.alt} maxLength="160" onChange={(event) =>
                  onChange(gallery.map((entry, current) => current === index ? { ...entry, alt: event.target.value } : entry))
                } /></label>
                <div className="admin-image-actions">
                  {index > 0 && <button type="button" onClick={() => move(index, 0)}>Đặt làm ảnh đại diện</button>}
                  {index > 0 && <button type="button" onClick={() => move(index, index - 1)}>Lên</button>}
                  {index < gallery.length - 1 && <button type="button" onClick={() => move(index, index + 1)}>Xuống</button>}
                  <button type="button" onClick={() => onChange(gallery.filter((_, current) => current !== index))}>Gỡ khỏi sản phẩm</button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </fieldset>
  )
}

export function ProductEditor({ product, onSaved, onNotice, onError }) {
  const [draft, setDraft] = useState(() => makeDraft(product))
  const [busy, setBusy] = useState(false)
  const [uploading, setUploading] = useState(false)
  const dirty = JSON.stringify(draft) !== JSON.stringify(makeDraft(product))
  const update = (field, value) => setDraft((previous) => ({ ...previous, [field]: value }))

  const save = async (event) => {
    event.preventDefault()
    setBusy(true)
    onError('')
    try {
      const suffix = product ? '/' + product.id : ''
      const saved = await shopRequest('/admin/products' + suffix, {
        method: product ? 'PUT' : 'POST',
        data: { ...draft, highlights: draft.highlights.split('\n').filter((line) => line.trim()) },
      })
      setDraft(makeDraft(saved))
      onSaved(saved)
      onNotice('Đã lưu bản nháp.')
    } catch (error) {
      onError(error.message)
    } finally {
      setBusy(false)
    }
  }

  const publish = async (published) => {
    setBusy(true)
    onError('')
    try {
      const saved = await shopRequest('/admin/products/' + product.id + '/publication', { method: 'PUT', data: { published } })
      onSaved(saved)
      onNotice(published ? 'Đã đăng sản phẩm lên website.' : 'Đã ẩn sản phẩm khỏi website.')
    } catch (error) {
      onError(error.message)
    } finally {
      setBusy(false)
    }
  }

  const upload = async (files) => {
    if (files.length === 0) return
    if (files.length + draft.gallery.length > 12) {
      onError('Tối đa 12 ảnh cho mỗi sản phẩm.')
      return
    }
    setUploading(true)
    onError('')
    try {
      const valid = files.filter((file) => file.size <= 5 * 1024 * 1024 && ['image/jpeg', 'image/png', 'image/webp'].includes(file.type))
      const results = await Promise.allSettled(valid.map((file) => shopRequest('/admin/media', { method: 'POST', file })))
      const added = results.flatMap((result) => result.status === 'fulfilled' ? [result.value] : [])
      setDraft((previous) => ({ ...previous, gallery: [...previous.gallery, ...added] }))
      if (added.length < files.length) onError('Có ảnh không tải lên được. Kiểm tra định dạng, dung lượng và thử lại.')
      if (added.length) onNotice('Đã tải ảnh lên. Lưu bản nháp để giữ thay đổi cho sản phẩm.')
    } finally {
      setUploading(false)
    }
  }

  return (
    <form className="admin-panel admin-editor" onSubmit={save}>
      <div className="admin-panel-heading">
        <div>
          <p className="eyebrow">{product?.isPublished ? (product.hasChanges ? 'Đang bán · có bản nháp' : 'Đang bán') : 'Bản nháp'}</p>
          <h2>{product?.name || 'Thêm sản phẩm'}</h2>
        </div>
        {dirty && <span className="admin-state">Chưa lưu thay đổi</span>}
      </div>
      <fieldset className="admin-editor-fields" disabled={busy || uploading}>
        <ProductFields draft={draft} setDraft={setDraft} />
        <VariantsEditor variants={draft.variants} onChange={(value) => update('variants', value)} />
        <ImagesEditor gallery={draft.gallery} onChange={(value) => update('gallery', value)} onUpload={upload} uploading={uploading} />
      </fieldset>
      <div className="admin-actions">
        <button className="btn" type="submit" disabled={busy || uploading}>{busy ? 'Đang lưu…' : 'Lưu bản nháp'}</button>
        {product && !dirty && (
          <>
            <a className="btn btn-outline" href={'/?preview=' + product.id + '#san-pham/' + product.id} target="_blank" rel="noreferrer">Xem bản nháp</a>
            {(!product.isPublished || product.hasChanges) && <button className="btn btn-gold" type="button" disabled={busy || uploading} onClick={() => publish(true)}>Đăng lên website</button>}
            {product.isPublished && <button className="btn btn-outline" type="button" disabled={busy || uploading} onClick={() => publish(false)}>Ẩn sản phẩm</button>}
          </>
        )}
      </div>
    </form>
  )
}

export function ProductPicker({ products, selected, onSelect }) {
  return (
    <aside className="admin-panel admin-product-list">
      <div className="admin-panel-heading">
        <h2>Sản phẩm</h2>
        <button className="btn btn-outline" type="button" onClick={() => onSelect('new')}>Thêm mới</button>
      </div>
      {products.length === 0 && <p className="admin-muted">Chưa có sản phẩm.</p>}
      {products.map((product) => (
        <button key={product.id} type="button" className="admin-product-choice" aria-pressed={selected === product.id}
          onClick={() => onSelect(product.id)}>
          {product.image && <img src={product.image} alt="" />}
          <span>
            <strong>{product.name}</strong>
            <small>{fmt(product.price)} · {product.isPublished ? 'Đang bán' : 'Bản nháp'}</small>
          </span>
        </button>
      ))}
    </aside>
  )
}

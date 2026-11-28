
export const SHIPPING_FEE = 30000
export const COUPON_CODE_PATTERN = /^[A-Z0-9][A-Z0-9_-]{2,31}$/

export function normalizeCouponCode(value) {
  return typeof value === 'string' ? value.trim().toUpperCase() : ''
}

export const PAYMENT_LABELS = {
  cod: 'Thanh toán khi nhận hàng',
  bank: 'Chuyển khoản VietQR',
  zalo: 'Đơn qua Zalo',
}

export const ORDER_STATUSES = {
  new: 'Mới',
  confirmed: 'Đã xác nhận',
  shipping: 'Đang giao',
  completed: 'Hoàn tất',
  cancelled: 'Đã hủy',
}

export function normalizeOrderPhone(value) {
  if (typeof value !== 'string' || !/^\+?[\d\s().-]{7,24}$/.test(value.trim())) return ''
  const digits = value.replace(/\D/g, '').replace(/^(?:0084|84)(?=\d{9,10}$)/, '0')
  return /^\d{7,15}$/.test(digits) ? digits : ''
}

export function cartLineId(productId, variant) {
  const weight = variant.weight.split(' (')[0]
  return weight === '100g' ? productId : productId + ':' + weight
}

export function productGallery(product) {
  return product.gallery?.length ? product.gallery : product.image ? [{ src: product.image, alt: product.name }] : []
}

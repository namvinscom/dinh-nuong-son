const endpoint = 'https://script.google.com/macros/s/AKfycbxLNdvUk6i6QZLxFfZXNdbyhuX5Qr-SFWu55aMsQ25c128xlQaUJM3yeFeAh8UxzkOE/exec'

export async function submitPagesOrder(data) {
  let result
  try {
    const response = await fetch(endpoint, {
      method: 'POST',
      credentials: 'omit',
      body: JSON.stringify({ action: 'checkout', ...data }),
      signal: AbortSignal.timeout(30000),
    })
    if (response.ok) result = await response.json()
  } catch {
    // Google may also return an HTML error page for an unavailable deployment.
  }
  if (result?.error) throw new Error(result.error)
  if (!/^W[0-9]+$/.test(result?.code)) {
    throw new Error('Chưa nhận được xác nhận từ cửa hàng. Bạn có thể gửi lại hoặc liên hệ qua số điện thoại bên dưới.')
  }
  return { code: result.code }
}

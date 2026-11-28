
export async function shopRequest(path, { method = 'GET', data, file, signal } = {}) {
  const options = { method, signal }
  if (file) {
    options.headers = { 'Content-Type': file.type }
    options.body = file
  } else if (data !== undefined) {
    options.headers = { 'Content-Type': 'application/json' }
    options.body = JSON.stringify(data)
  }
  const response = await fetch('/api' + path, options)
  const result = await response.json().catch(() => null)
  if (!response.ok || result === null) {
    const error = new Error(result?.error || 'Không kết nối được với hệ thống cửa hàng. Vui lòng thử lại.')
    error.status = response.status
    throw error
  }
  return result
}

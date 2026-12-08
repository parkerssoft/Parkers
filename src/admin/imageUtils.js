import { api } from './adminApi.js'

/** Resizes an image in the browser and returns a JPEG File (keeps uploads small and fast to load). */
export async function resizeImage(file, maxSide, quality, name) {
  const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' })
  const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height))
  const w = Math.round(bitmap.width * scale)
  const h = Math.round(bitmap.height * scale)
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d')
  ctx.fillStyle = '#ffffff' // transparent PNGs get a white background instead of black
  ctx.fillRect(0, 0, w, h)
  ctx.drawImage(bitmap, 0, 0, w, h)
  bitmap.close?.()
  const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', quality))
  return { file: new File([blob], name, { type: 'image/jpeg' }), width: w, height: h }
}

export async function uploadFile(file) {
  const form = new FormData()
  form.append('file', file)
  const { url } = await api('/uploads', { method: 'POST', form })
  return url
}

/** Centre-crops an image to a square and resizes it (for profile photos). Returns a JPEG File. */
export async function squarePhoto(file, size, name) {
  const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' })
  const side = Math.min(bitmap.width, bitmap.height)
  // Bias the crop slightly upwards so faces in portrait photos stay in frame
  const sx = (bitmap.width - side) / 2
  const sy = bitmap.height > bitmap.width ? (bitmap.height - side) * 0.25 : 0
  const out = Math.min(size, side)
  const canvas = document.createElement('canvas')
  canvas.width = out
  canvas.height = out
  const ctx = canvas.getContext('2d')
  ctx.fillStyle = '#ffffff'
  ctx.fillRect(0, 0, out, out)
  ctx.drawImage(bitmap, sx, sy, side, side, 0, 0, out, out)
  bitmap.close?.()
  const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.85))
  return new File([blob], name, { type: 'image/jpeg' })
}

import { api, json } from './api'

export async function uploadMedia(file: File, kind: 'image' | 'file') {
  let blob: Blob = file
  if (kind === 'image') {
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) throw new Error('Choose a JPEG, PNG, or WebP photograph.')
    if (file.size > 20_000_000) throw new Error('Please choose a photograph smaller than 20 MB.')
    const bitmap = await createImageBitmap(file)
    const scale = Math.min(1, 1600 / Math.max(bitmap.width, bitmap.height))
    const canvas = document.createElement('canvas')
    canvas.width = Math.round(bitmap.width * scale); canvas.height = Math.round(bitmap.height * scale)
    const context = canvas.getContext('2d')!
    context.fillStyle = '#ffffff'; context.fillRect(0, 0, canvas.width, canvas.height)
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height); bitmap.close()
    blob = await new Promise<Blob>((resolve, reject) => canvas.toBlob(b => b ? resolve(b) : reject(new Error('Couldn’t prepare that photo. Try another.')), 'image/jpeg', .85))
  }
  if (blob.size > 2_500_000) throw new Error('Choose a smaller file. Uploads are limited to 2.5 MB; larger music files can be added through Sanity Studio.')
  const dataUrl = await new Promise<string>((resolve, reject) => { const r = new FileReader(); r.onload = () => resolve(r.result as string); r.onerror = () => reject(new Error('Couldn’t read that file.')); r.readAsDataURL(blob) })
  return api<{ url: string; assetRef: string }>('upload', json({ kind, filename: kind === 'image' ? file.name.replace(/\.[^.]+$/, '.jpg') : file.name, contentType: kind === 'image' ? 'image/jpeg' : 'audio/mpeg', data: dataUrl.split(',')[1] }))
}

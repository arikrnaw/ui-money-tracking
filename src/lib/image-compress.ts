/**
 * Resize & compress uploaded wallpaper image on the client (max 1920px, JPEG 0.82)
 * so it stays sharp on retina/mobile screens while remaining lightweight (~150-350KB)
 * for instant cloud sync in PostgreSQL and localStorage.
 */
export async function compressWallpaperFile(file: File): Promise<string> {
  const objectUrl = URL.createObjectURL(file)
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image()
      el.onload = () => resolve(el)
      el.onerror = () => reject(new Error('Gagal membaca file gambar.'))
      el.src = objectUrl
    })

    const maxDim = 1920
    let { width, height } = img
    if (width > maxDim || height > maxDim) {
      const ratio = Math.min(maxDim / width, maxDim / height)
      width = Math.round(width * ratio)
      height = Math.round(height * ratio)
    }

    const canvas = document.createElement('canvas')
    canvas.width = width
    canvas.height = height
    const ctx = canvas.getContext('2d')
    if (!ctx) throw new Error('Canvas tidak tersedia.')
    ctx.drawImage(img, 0, 0, width, height)

    return canvas.toDataURL('image/jpeg', 0.82)
  } finally {
    URL.revokeObjectURL(objectUrl)
  }
}

export async function compressReceiptFile(
  file: File,
): Promise<{ previewUrl: string; base64: string; mime_type: 'image/jpeg' }> {
  const objectUrl = URL.createObjectURL(file)
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image()
      el.onload = () => resolve(el)
      el.onerror = () => reject(new Error('Gagal membaca foto struk.'))
      el.src = objectUrl
    })

    const maxDim = 1400
    let { width, height } = img
    if (width > maxDim || height > maxDim) {
      const ratio = Math.min(maxDim / width, maxDim / height)
      width = Math.round(width * ratio)
      height = Math.round(height * ratio)
    }

    const canvas = document.createElement('canvas')
    canvas.width = width
    canvas.height = height
    const ctx = canvas.getContext('2d')
    if (!ctx) throw new Error('Canvas tidak tersedia.')
    ctx.drawImage(img, 0, 0, width, height)

    const dataUrl = canvas.toDataURL('image/jpeg', 0.82)
    return {
      previewUrl: dataUrl,
      base64: dataUrl.replace(/^data:image\/jpeg;base64,/, ''),
      mime_type: 'image/jpeg',
    }
  } finally {
    URL.revokeObjectURL(objectUrl)
  }
}

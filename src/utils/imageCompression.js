/**
 * TripMe — Compresión de imágenes para los recuerdos del diario.
 *
 * Convierte cualquier imagen seleccionada por la persona en un JPEG ligero
 * usando un <canvas> oculto (nunca se agrega al DOM). El resultado queda como
 * data URL, listo para guardarse en `photoUrl` dentro de localStorage o para
 * subirse a Supabase más adelante (ahí conviene convertir el data URL a Blob).
 */

const DEFAULT_OPTIONS = {
  /** Ancho máximo en píxeles. Nunca agrandamos imágenes más chicas. */
  maxWidth: 800,
  /** Calidad JPEG inicial (0–1). */
  quality: 0.75,
  /** Peso máximo objetivo en bytes (~100 KB). */
  maxBytes: 100 * 1024,
  /** Formato de salida. JPEG comprime mucho mejor que PNG para fotos. */
  mimeType: 'image/jpeg',
}

function loadImageFromFile(file) {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file)
    const image = new Image()

    image.onload = () => {
      URL.revokeObjectURL(objectUrl)
      resolve(image)
    }
    image.onerror = () => {
      URL.revokeObjectURL(objectUrl)
      reject(new Error('No se pudo leer la imagen seleccionada.'))
    }

    image.src = objectUrl
  })
}

function canvasToBlob(canvas, mimeType, quality) {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) resolve(blob)
        else reject(new Error('No se pudo comprimir la imagen.'))
      },
      mimeType,
      quality,
    )
  })
}

function blobToDataUrl(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result))
    reader.onerror = () => reject(new Error('No se pudo preparar la imagen.'))
    reader.readAsDataURL(blob)
  })
}

/**
 * Comprime una imagen y la deja por debajo del peso objetivo.
 *
 * Estrategia: primero baja la calidad JPEG y, si aún no alcanza, reduce las
 * dimensiones en pasos del 15 %. El canvas se mantiene fuera del DOM.
 *
 * @param {File|Blob} file Imagen elegida por la persona.
 * @param {{ maxWidth?: number, quality?: number, maxBytes?: number }} [options]
 * @returns {Promise<{ dataUrl: string, blob: Blob, width: number, height: number, size: number }>}
 */
export async function compressImage(file, options = {}) {
  if (!file || (file.type && !file.type.startsWith('image/'))) {
    throw new Error('El archivo seleccionado no es una imagen.')
  }

  const { maxWidth, quality: initialQuality, maxBytes, mimeType } = {
    ...DEFAULT_OPTIONS,
    ...options,
  }

  const image = await loadImageFromFile(file)
  const naturalWidth = image.naturalWidth || image.width
  const naturalHeight = image.naturalHeight || image.height

  if (!naturalWidth || !naturalHeight) {
    throw new Error('La imagen no tiene dimensiones válidas.')
  }

  // Canvas oculto: se crea en memoria y nunca se inserta en el documento.
  const canvas = document.createElement('canvas')
  canvas.style.display = 'none'
  const context = canvas.getContext('2d')
  if (!context) {
    throw new Error('Tu navegador no permite procesar imágenes.')
  }

  const scale = Math.min(1, maxWidth / naturalWidth)
  let width = Math.max(1, Math.round(naturalWidth * scale))
  let height = Math.max(1, Math.round(naturalHeight * scale))
  let quality = initialQuality
  let blob = null

  for (let attempt = 0; attempt < 8; attempt += 1) {
    canvas.width = Math.max(1, Math.round(width))
    canvas.height = Math.max(1, Math.round(height))

    // JPEG no tiene canal alfa: pintamos un fondo cálido para no dejar negro.
    context.fillStyle = '#FFFCF6'
    context.fillRect(0, 0, canvas.width, canvas.height)
    context.drawImage(image, 0, 0, canvas.width, canvas.height)

    blob = await canvasToBlob(canvas, mimeType, quality)
    if (blob.size <= maxBytes) break

    if (quality > 0.45) {
      quality = Math.max(0.45, quality - 0.1)
    } else {
      width *= 0.85
      height *= 0.85
    }
  }

  if (!blob) {
    throw new Error('No se pudo comprimir la imagen.')
  }

  const dataUrl = await blobToDataUrl(blob)

  return {
    dataUrl,
    blob,
    width: canvas.width,
    height: canvas.height,
    size: blob.size,
  }
}

/** Formatea bytes como "84 KB" para mostrarlo en la interfaz. */
export function formatFileSize(bytes) {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 KB'
  return `${Math.max(1, Math.round(bytes / 1024))} KB`
}

import type { Annotation } from '../types/annotations'
import type { ImageAsset } from '../types/project'

const downloadDataUrl = (dataUrl: string, filename: string): void => {
  const link = document.createElement('a')
  link.href = dataUrl
  link.download = filename
  link.click()
}

const loadImage = (src: string): Promise<HTMLImageElement> =>
  new Promise((resolve, reject) => {
    const image = new window.Image()
    image.crossOrigin = 'anonymous'
    image.onload = () => resolve(image)
    image.onerror = reject
    image.src = src
  })

const drawArrowHead = (
  ctx: CanvasRenderingContext2D,
  tipX: number,
  tipY: number,
  angle: number,
  size: number,
): void => {
  const leftX = tipX - size * Math.cos(angle - Math.PI / 6)
  const leftY = tipY - size * Math.sin(angle - Math.PI / 6)
  const rightX = tipX - size * Math.cos(angle + Math.PI / 6)
  const rightY = tipY - size * Math.sin(angle + Math.PI / 6)

  ctx.beginPath()
  ctx.moveTo(tipX, tipY)
  ctx.lineTo(leftX, leftY)
  ctx.lineTo(rightX, rightY)
  ctx.closePath()
  ctx.fill()
}

const drawAnnotation = (
  ctx: CanvasRenderingContext2D,
  annotation: Annotation,
): void => {
  if (annotation.hidden) {
    return
  }

  ctx.save()
  ctx.globalAlpha = annotation.opacity

  switch (annotation.type) {
    case 'text': {
      const text = annotation.text.trim() || 'Note'
      ctx.font = `${annotation.fontSize}px "Space Grotesk", "Plus Jakarta Sans", sans-serif`
      ctx.textBaseline = 'top'

      const textWidth = ctx.measureText(text).width
      const textHeight = annotation.fontSize * 1.3

      if (annotation.hasBackground) {
        ctx.fillStyle = annotation.backgroundColor
        ctx.fillRect(annotation.x - 8, annotation.y - 6, textWidth + 16, textHeight + 12)
      }

      ctx.fillStyle = annotation.color
      ctx.fillText(text, annotation.x, annotation.y)
      break
    }
    case 'arrow': {
      const endX = annotation.x + annotation.dx
      const endY = annotation.y + annotation.dy
      ctx.strokeStyle = annotation.color
      ctx.fillStyle = annotation.color
      ctx.lineWidth = annotation.strokeWidth
      ctx.lineCap = 'round'
      ctx.beginPath()
      ctx.moveTo(annotation.x, annotation.y)
      ctx.lineTo(endX, endY)
      ctx.stroke()
      const angle = Math.atan2(annotation.dy, annotation.dx)
      drawArrowHead(ctx, endX, endY, angle, annotation.arrowHeadSize)
      break
    }
    case 'box': {
      ctx.fillStyle = annotation.fill
      ctx.strokeStyle = annotation.color
      ctx.lineWidth = annotation.strokeWidth
      ctx.fillRect(annotation.x, annotation.y, annotation.width, annotation.height)
      ctx.strokeRect(annotation.x, annotation.y, annotation.width, annotation.height)

      const label = annotation.label.trim()
      if (label.length > 0) {
        ctx.font = `${annotation.fontSize}px "Plus Jakarta Sans", sans-serif`
        const labelWidth = ctx.measureText(label).width
        const labelHeight = annotation.fontSize * 1.4
        ctx.fillStyle = 'rgba(15, 23, 42, 0.78)'
        ctx.fillRect(
          annotation.x,
          annotation.y - labelHeight - 6,
          labelWidth + 16,
          labelHeight + 4,
        )
        ctx.fillStyle = '#f8fafc'
        ctx.textBaseline = 'top'
        ctx.fillText(label, annotation.x + 8, annotation.y - labelHeight + 1)
      }
      break
    }
    case 'pin': {
      ctx.fillStyle = annotation.color
      ctx.beginPath()
      ctx.arc(annotation.x, annotation.y, annotation.size, 0, Math.PI * 2)
      ctx.fill()

      ctx.fillStyle = '#ffffff'
      ctx.font = `${annotation.fontSize - 2}px "Space Grotesk", sans-serif`
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillText(String(annotation.number), annotation.x, annotation.y + 0.5)

      const note = annotation.note.trim()
      if (note) {
        ctx.textAlign = 'left'
        ctx.textBaseline = 'top'
        ctx.font = `${annotation.fontSize}px "Plus Jakarta Sans", sans-serif`
        ctx.fillStyle = annotation.color
        ctx.fillText(note, annotation.x + annotation.size + 8, annotation.y - annotation.size)
      }
      break
    }
    case 'draw': {
      if (annotation.points.length < 4) {
        break
      }

      ctx.strokeStyle = annotation.color
      ctx.lineWidth = annotation.strokeWidth
      ctx.lineJoin = 'round'
      ctx.lineCap = 'round'
      ctx.beginPath()
      ctx.moveTo(annotation.points[0], annotation.points[1])
      for (let index = 2; index < annotation.points.length; index += 2) {
        ctx.lineTo(annotation.points[index], annotation.points[index + 1])
      }
      ctx.stroke()
      break
    }
    default:
      break
  }

  ctx.restore()
}

export const exportAnnotatedPng = async (
  image: ImageAsset,
  annotations: Annotation[],
  filename = 'spatial-prompt.png',
): Promise<void> => {
  const imageElement = await loadImage(image.dataUrl)
  const canvas = document.createElement('canvas')
  canvas.width = image.width
  canvas.height = image.height
  const ctx = canvas.getContext('2d')

  if (!ctx) {
    throw new Error('Canvas rendering context is unavailable')
  }

  ctx.drawImage(imageElement, 0, 0, image.width, image.height)
  annotations.forEach((annotation) => drawAnnotation(ctx, annotation))
  downloadDataUrl(canvas.toDataURL('image/png'), filename)
}

export const exportOriginalImage = (
  image: ImageAsset,
  filename = 'original-image.png',
): void => {
  downloadDataUrl(image.dataUrl, filename)
}

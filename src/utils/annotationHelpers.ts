import type { Annotation } from '../types/annotations'
import { createId } from './ids'

export const getNextPinNumber = (annotations: Annotation[]): number => {
  const highest = annotations.reduce((max, annotation) => {
    if (annotation.type !== 'pin') {
      return max
    }

    return Math.max(max, annotation.number)
  }, 0)

  return highest + 1
}

export const nudgeAnnotation = (
  annotation: Annotation,
  dx: number,
  dy: number,
): Annotation => {
  switch (annotation.type) {
    case 'text':
    case 'arrow':
    case 'box':
    case 'pin':
      return { ...annotation, x: annotation.x + dx, y: annotation.y + dy }
    case 'draw': {
      const points = annotation.points.map((point, index) =>
        index % 2 === 0 ? point + dx : point + dy,
      )
      return { ...annotation, points }
    }
    default:
      return annotation
  }
}

export const duplicateAnnotations = (
  source: Annotation[],
  startPin: number,
  offset = 24,
): { duplicated: Annotation[]; nextPinNumber: number } => {
  let nextPin = startPin
  const duplicated = source.map((annotation) => {
    const id = createId(annotation.type)

    switch (annotation.type) {
      case 'text':
      case 'arrow':
      case 'box':
        return { ...annotation, id, x: annotation.x + offset, y: annotation.y + offset }
      case 'pin': {
        const pin = {
          ...annotation,
          id,
          x: annotation.x + offset,
          y: annotation.y + offset,
          number: nextPin,
        }
        nextPin += 1
        return pin
      }
      case 'draw':
        return {
          ...annotation,
          id,
          points: annotation.points.map((point, index) =>
            index % 2 === 0 ? point + offset : point + offset,
          ),
        }
      default:
        return annotation
    }
  })

  return {
    duplicated,
    nextPinNumber: nextPin,
  }
}

export const patchAnnotationById = (
  annotations: Annotation[],
  id: string,
  updater: (annotation: Annotation) => Annotation,
): Annotation[] =>
  annotations.map((annotation) =>
    annotation.id === id ? updater(annotation) : annotation,
  )

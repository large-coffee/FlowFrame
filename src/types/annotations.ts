export type ToolType = 'select' | 'text' | 'arrow' | 'box' | 'pin' | 'draw'
export type AnnotationType = Exclude<ToolType, 'select'>

export interface Point {
  x: number
  y: number
}

export interface BaseAnnotation {
  id: string
  type: AnnotationType
  color: string
  opacity: number
  locked?: boolean
  hidden?: boolean
  createdAt: number
}

export interface TextAnnotation extends BaseAnnotation {
  type: 'text'
  x: number
  y: number
  text: string
  fontSize: number
  hasBackground: boolean
  backgroundColor: string
}

export interface ArrowAnnotation extends BaseAnnotation {
  type: 'arrow'
  x: number
  y: number
  dx: number
  dy: number
  strokeWidth: number
  arrowHeadSize: number
}

export interface BoxAnnotation extends BaseAnnotation {
  type: 'box'
  x: number
  y: number
  width: number
  height: number
  strokeWidth: number
  fill: string
  label: string
  fontSize: number
}

export interface PinAnnotation extends BaseAnnotation {
  type: 'pin'
  x: number
  y: number
  number: number
  note: string
  size: number
  fontSize: number
}

export interface DrawAnnotation extends BaseAnnotation {
  type: 'draw'
  points: number[]
  strokeWidth: number
}

export type Annotation =
  | TextAnnotation
  | ArrowAnnotation
  | BoxAnnotation
  | PinAnnotation
  | DrawAnnotation

export const isTransformableAnnotation = (
  annotation: Annotation,
): annotation is BoxAnnotation => annotation.type === 'box'

export const isTextAnnotation = (
  annotation: Annotation,
): annotation is TextAnnotation => annotation.type === 'text'

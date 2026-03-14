import type { Annotation } from './annotations'

export interface ImageAsset {
  name: string
  dataUrl: string
  width: number
  height: number
}

export type ThemeMode = 'light' | 'dark'

export interface ToolDefaults {
  color: string
  strokeWidth: number
  fontSize: number
  opacity: number
  arrowHeadSize: number
  textBackground: boolean
  textBackgroundColor: string
  boxFill: string
  pinSize: number
}

export interface PersistedProject {
  version: 1
  image: ImageAsset | null
  annotations: Annotation[]
  nextPinNumber: number
  theme: ThemeMode
}

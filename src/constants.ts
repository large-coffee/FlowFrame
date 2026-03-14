import type { ToolType } from './types/annotations'
import type { ToolDefaults } from './types/project'

export const STORAGE_KEY = 'spatial-prompting.studio.v1'
export const MIN_ZOOM = 0.1
export const MAX_ZOOM = 8
export const ZOOM_STEP = 1.15

export const TOOL_ORDER: ToolType[] = [
  'select',
  'text',
  'arrow',
  'box',
  'pin',
  'draw',
]

export const TOOL_LABELS: Record<ToolType, string> = {
  select: 'Select',
  text: 'Text',
  arrow: 'Arrow',
  box: 'Box',
  pin: 'Pin',
  draw: 'Draw',
}

export const TOOL_SHORTCUTS: Record<ToolType, string> = {
  select: 'V',
  text: 'T',
  arrow: 'A',
  box: 'B',
  pin: 'P',
  draw: 'D',
}

export const MOTION_PLACEHOLDERS = [
  'Head turns toward light',
  'Smoke rises slowly',
  'Camera pushes in',
  'Fabric flutters',
  'Eyes blink once',
  'Background remains static',
] as const

export const DEFAULT_TOOL_DEFAULTS: ToolDefaults = {
  color: '#ef4444',
  strokeWidth: 3,
  fontSize: 22,
  opacity: 1,
  arrowHeadSize: 16,
  textBackground: true,
  textBackgroundColor: 'rgba(15, 23, 42, 0.72)',
  boxFill: 'rgba(14, 165, 233, 0.12)',
  pinSize: 12,
}

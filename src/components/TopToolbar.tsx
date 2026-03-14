import {
  ArrowRight,
  Download,
  FilePlus2,
  MapPin,
  Maximize2,
  Minus,
  MoonStar,
  MousePointer2,
  PenLine,
  Plus,
  Redo2,
  RotateCcw,
  Square,
  SunMedium,
  Type,
  Undo2,
  Upload,
} from 'lucide-react'
import type { ReactNode } from 'react'
import { TOOL_LABELS } from '../constants'
import type { ToolType } from '../types/annotations'
import type { ThemeMode } from '../types/project'
import { IconButton } from './IconButton'

interface TopToolbarProps {
  activeTool: ToolType
  canUndo: boolean
  canRedo: boolean
  hasImage: boolean
  theme: ThemeMode
  onUploadClick: () => void
  onToolChange: (tool: ToolType) => void
  onUndo: () => void
  onRedo: () => void
  onFit: () => void
  onResetZoom: () => void
  onZoomIn: () => void
  onZoomOut: () => void
  onExportPng: () => void
  onNewProject: () => void
  onThemeToggle: () => void
}

const toolIcons: Record<ToolType, ReactNode> = {
  select: <MousePointer2 size={14} />,
  text: <Type size={14} />,
  arrow: <ArrowRight size={14} />,
  box: <Square size={14} />,
  pin: <MapPin size={14} />,
  draw: <PenLine size={14} />,
}

export const TopToolbar = ({
  activeTool,
  canUndo,
  canRedo,
  hasImage,
  theme,
  onUploadClick,
  onToolChange,
  onUndo,
  onRedo,
  onFit,
  onResetZoom,
  onZoomIn,
  onZoomOut,
  onExportPng,
  onNewProject,
  onThemeToggle,
}: TopToolbarProps) => (
  <header className="panel flex items-center gap-2 overflow-x-auto px-3 py-2">
    <IconButton
      label="Upload"
      icon={<Upload size={14} />}
      onClick={onUploadClick}
      shortcut="U"
    />

    <div className="mx-1 h-7 w-px bg-slate-200 dark:bg-slate-700" />

    {(['select', 'text', 'arrow', 'box', 'pin', 'draw'] as ToolType[]).map((tool) => (
      <IconButton
        key={tool}
        label={TOOL_LABELS[tool]}
        icon={toolIcons[tool]}
        active={activeTool === tool}
        disabled={!hasImage && tool !== 'select'}
        onClick={() => onToolChange(tool)}
      />
    ))}

    <div className="mx-1 h-7 w-px bg-slate-200 dark:bg-slate-700" />

    <IconButton label="Undo" icon={<Undo2 size={14} />} onClick={onUndo} disabled={!canUndo} shortcut="Ctrl/Cmd+Z" />
    <IconButton label="Redo" icon={<Redo2 size={14} />} onClick={onRedo} disabled={!canRedo} shortcut="Ctrl/Cmd+Y" />

    <div className="mx-1 h-7 w-px bg-slate-200 dark:bg-slate-700" />

    <IconButton label="Fit" icon={<Maximize2 size={14} />} onClick={onFit} disabled={!hasImage} />
    <IconButton label="Reset" icon={<RotateCcw size={14} />} onClick={onResetZoom} disabled={!hasImage} />
    <IconButton label="Zoom In" icon={<Plus size={14} />} onClick={onZoomIn} disabled={!hasImage} />
    <IconButton label="Zoom Out" icon={<Minus size={14} />} onClick={onZoomOut} disabled={!hasImage} />

    <div className="mx-1 h-7 w-px bg-slate-200 dark:bg-slate-700" />

    <IconButton
      label="Export PNG"
      icon={<Download size={14} />}
      onClick={onExportPng}
      disabled={!hasImage}
    />
    <IconButton label="New Project" icon={<FilePlus2 size={14} />} onClick={onNewProject} />

    <button
      type="button"
      onClick={onThemeToggle}
      className="ml-auto rounded-xl border border-slate-200 bg-white/90 p-2 text-slate-600 transition hover:border-slate-300 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900/80 dark:text-slate-300 dark:hover:border-slate-500"
      aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
      title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
    >
      {theme === 'dark' ? <SunMedium size={16} /> : <MoonStar size={16} />}
    </button>
  </header>
)

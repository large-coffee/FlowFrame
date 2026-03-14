import {
  ArrowRight,
  MapPin,
  MousePointer2,
  PenLine,
  Square,
  Type,
} from 'lucide-react'
import clsx from 'clsx'
import type { ReactNode } from 'react'
import { MOTION_PLACEHOLDERS, TOOL_LABELS, TOOL_SHORTCUTS } from '../constants'
import type { ToolType } from '../types/annotations'

interface ToolSidebarProps {
  activeTool: ToolType
  hasImage: boolean
  onToolChange: (tool: ToolType) => void
}

const tools: Array<{
  tool: ToolType
  icon: ReactNode
  description: string
}> = [
  {
    tool: 'select',
    icon: <MousePointer2 size={15} />,
    description: 'Select, move, and edit annotations.',
  },
  {
    tool: 'text',
    icon: <Type size={15} />,
    description: 'Add direct motion notes like "Eyes blink once".',
  },
  {
    tool: 'arrow',
    icon: <ArrowRight size={15} />,
    description: 'Show direction and travel paths.',
  },
  {
    tool: 'box',
    icon: <Square size={15} />,
    description: 'Mark regions that move or stay static.',
  },
  {
    tool: 'pin',
    icon: <MapPin size={15} />,
    description: 'Pin exact instruction points.',
  },
  {
    tool: 'draw',
    icon: <PenLine size={15} />,
    description: 'Sketch freeform motion curves.',
  },
]

export const ToolSidebar = ({
  activeTool,
  hasImage,
  onToolChange,
}: ToolSidebarProps) => (
  <aside className="panel flex h-full flex-col gap-4 p-3">
    <div>
      <p className="panel-title">Tools</p>
      <div className="mt-2 space-y-2">
        {tools.map((item) => {
          const disabled = !hasImage && item.tool !== 'select'
          return (
            <button
              key={item.tool}
              type="button"
              disabled={disabled}
              onClick={() => onToolChange(item.tool)}
              className={clsx(
                'w-full rounded-xl border px-3 py-2 text-left transition',
                'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500/60',
                activeTool === item.tool
                  ? 'border-cyan-400/70 bg-cyan-500/15 text-cyan-700 dark:border-cyan-400/80 dark:bg-cyan-300/20 dark:text-cyan-100'
                  : 'border-slate-200/90 bg-white/85 text-slate-600 hover:border-slate-300 hover:bg-slate-100/70 dark:border-slate-700 dark:bg-slate-900/65 dark:text-slate-300 dark:hover:border-slate-500 dark:hover:bg-slate-800/70',
                disabled &&
                  'cursor-not-allowed border-slate-200/70 bg-slate-100/70 text-slate-400 dark:border-slate-700/40 dark:bg-slate-900/35 dark:text-slate-600',
              )}
            >
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-2 font-medium">
                  {item.icon}
                  {TOOL_LABELS[item.tool]}
                </span>
                <kbd className="rounded border border-slate-300/70 px-1.5 py-0.5 text-[10px] text-slate-500 dark:border-slate-600 dark:text-slate-400">
                  {TOOL_SHORTCUTS[item.tool]}
                </kbd>
              </div>
              <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
                {item.description}
              </p>
            </button>
          )
        })}
      </div>
    </div>

    <div className="rounded-xl border border-slate-200/90 bg-slate-50/85 p-3 dark:border-slate-700 dark:bg-slate-900/60">
      <p className="panel-title">Prompt Ideas</p>
      <ul className="mt-2 space-y-1 text-xs text-slate-600 dark:text-slate-300">
        {MOTION_PLACEHOLDERS.slice(0, 4).map((item) => (
          <li key={item} className="rounded-md bg-white/70 px-2 py-1 dark:bg-slate-800/70">
            {item}
          </li>
        ))}
      </ul>
    </div>

    <div className="mt-auto rounded-xl border border-slate-200/90 bg-white/80 p-3 text-xs text-slate-500 dark:border-slate-700 dark:bg-slate-900/65 dark:text-slate-400">
      Spatial prompting focuses on what moves, where it moves, and what remains still.
    </div>
  </aside>
)

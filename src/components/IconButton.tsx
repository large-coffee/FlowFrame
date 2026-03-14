import clsx from 'clsx'
import type { ReactNode } from 'react'

interface IconButtonProps {
  label: string
  icon: ReactNode
  active?: boolean
  disabled?: boolean
  onClick: () => void
  shortcut?: string
  className?: string
}

export const IconButton = ({
  label,
  icon,
  active = false,
  disabled = false,
  onClick,
  shortcut,
  className,
}: IconButtonProps) => (
  <button
    type="button"
    title={shortcut ? `${label} (${shortcut})` : label}
    onClick={onClick}
    disabled={disabled}
    className={clsx(
      'inline-flex items-center gap-2 rounded-xl border px-3 py-2 text-xs font-semibold transition',
      'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500/60',
      active &&
        'border-cyan-400/70 bg-cyan-500/15 text-cyan-700 shadow-sm dark:border-cyan-400/80 dark:bg-cyan-300/20 dark:text-cyan-200',
      !active &&
        'border-slate-200 bg-white/90 text-slate-600 hover:border-slate-300 hover:bg-slate-100/80 dark:border-slate-700 dark:bg-slate-900/70 dark:text-slate-300 dark:hover:border-slate-500 dark:hover:bg-slate-800/70',
      disabled &&
        'cursor-not-allowed border-slate-200/70 bg-slate-100/70 text-slate-400 dark:border-slate-700/60 dark:bg-slate-900/35 dark:text-slate-600',
      className,
    )}
  >
    <span className="grid h-4 w-4 place-items-center">{icon}</span>
    <span>{label}</span>
    {shortcut ? (
      <kbd className="rounded border border-slate-300/70 bg-white/70 px-1 text-[10px] text-slate-500 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-400">
        {shortcut}
      </kbd>
    ) : null}
  </button>
)

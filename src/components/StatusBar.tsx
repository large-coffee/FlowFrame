import type { Point } from '../types/annotations'

interface StatusBarProps {
  zoom: number
  cursor: Point | null
  annotationCount: number
  selectedCount: number
}

export const StatusBar = ({
  zoom,
  cursor,
  annotationCount,
  selectedCount,
}: StatusBarProps) => (
  <footer className="panel flex items-center justify-between gap-3 px-4 py-2 text-xs text-slate-500 dark:text-slate-400">
    <div className="flex items-center gap-4">
      <span>
        Zoom: <strong className="text-slate-700 dark:text-slate-200">{Math.round(zoom * 100)}%</strong>
      </span>
      <span>
        Cursor:{' '}
        <strong className="text-slate-700 dark:text-slate-200">
          {cursor ? `${Math.round(cursor.x)}, ${Math.round(cursor.y)}` : '--'}
        </strong>
      </span>
    </div>

    <div className="flex items-center gap-4">
      <span>
        Notes: <strong className="text-slate-700 dark:text-slate-200">{annotationCount}</strong>
      </span>
      <span>
        Selected:{' '}
        <strong className="text-slate-700 dark:text-slate-200">{selectedCount}</strong>
      </span>
    </div>
  </footer>
)

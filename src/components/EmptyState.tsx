import { ImagePlus } from 'lucide-react'
import { MOTION_PLACEHOLDERS } from '../constants'

interface EmptyStateProps {
  onUploadClick: () => void
}

export const EmptyState = ({ onUploadClick }: EmptyStateProps) => (
  <div className="grid h-full place-items-center px-6 py-10">
    <div className="max-w-xl rounded-3xl border border-slate-200/80 bg-white/90 px-8 py-10 text-center shadow-panel dark:border-slate-700/80 dark:bg-slate-900/80">
      <div className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-cyan-500/15 text-cyan-700 dark:bg-cyan-300/20 dark:text-cyan-200">
        <ImagePlus size={26} />
      </div>
      <h2 className="mt-5 font-display text-2xl font-semibold text-slate-800 dark:text-slate-100">
        Upload an image to begin spatial prompting.
      </h2>
      <p className="mt-3 text-sm text-slate-600 dark:text-slate-300">
        Place notes, arrows, and motion cues directly on the image. Designed for planning AI image-to-video animation.
      </p>

      <div className="mt-5 grid grid-cols-2 gap-2 text-left text-xs text-slate-500 dark:text-slate-400">
        {MOTION_PLACEHOLDERS.map((item) => (
          <span
            key={item}
            className="rounded-lg border border-slate-200/70 bg-slate-50/90 px-2 py-1 dark:border-slate-700 dark:bg-slate-800/70"
          >
            {item}
          </span>
        ))}
      </div>

      <button
        type="button"
        onClick={onUploadClick}
        className="mt-6 rounded-xl bg-cyan-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-cyan-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500/70"
      >
        Upload Image
      </button>
    </div>
  </div>
)

import {
  BringToFront,
  ChevronDown,
  ChevronUp,
  Download,
  Layers,
  SendToBack,
  Trash2,
} from 'lucide-react'
import { MOTION_PLACEHOLDERS } from '../constants'
import type { Annotation } from '../types/annotations'
import type { ToolDefaults } from '../types/project'
import type { LayerAction } from '../utils/layerOrder'

interface PropertiesPanelProps {
  selected: Annotation[]
  defaults: ToolDefaults
  hasImage: boolean
  onUpdateDefaults: (defaults: Partial<ToolDefaults>) => void
  onUpdateSelected: (updater: (annotation: Annotation) => Annotation) => void
  onDeleteSelected: () => void
  onLayerAction: (action: LayerAction) => void
  onClearAll: () => void
  onExportOriginal: () => void
}

const sliderClass =
  'w-full accent-cyan-600 disabled:cursor-not-allowed disabled:opacity-40'

const panelFieldLabelClass = 'text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400'

export const PropertiesPanel = ({
  selected,
  defaults,
  hasImage,
  onUpdateDefaults,
  onUpdateSelected,
  onDeleteSelected,
  onLayerAction,
  onClearAll,
  onExportOriginal,
}: PropertiesPanelProps) => {
  const single = selected.length === 1 ? selected[0] : null

  return (
    <aside className="panel flex h-full flex-col gap-4 p-4">
      <div>
        <p className="panel-title">Properties</p>
        <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
          {selected.length === 0
            ? 'No selection. Adjust defaults for new annotations.'
            : selected.length === 1
              ? `Editing ${single?.type} annotation`
              : `Editing ${selected.length} annotations`}
        </p>
      </div>

      {selected.length === 0 ? (
        <div className="space-y-3">
          <div className="rounded-xl border border-slate-200/90 bg-white/80 p-3 dark:border-slate-700 dark:bg-slate-900/65">
            <p className={panelFieldLabelClass}>Default Color</p>
            <div className="mt-2 flex items-center gap-2">
              <input
                type="color"
                value={defaults.color}
                onChange={(event) => onUpdateDefaults({ color: event.target.value })}
                className="h-8 w-10 cursor-pointer rounded border border-slate-300 bg-transparent"
              />
              <input
                value={defaults.color}
                onChange={(event) => onUpdateDefaults({ color: event.target.value })}
                className="w-full rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs dark:border-slate-600 dark:bg-slate-800"
              />
            </div>
          </div>

          <div className="rounded-xl border border-slate-200/90 bg-white/80 p-3 dark:border-slate-700 dark:bg-slate-900/65">
            <p className={panelFieldLabelClass}>Default Stroke Width</p>
            <input
              type="range"
              min={1}
              max={16}
              value={defaults.strokeWidth}
              className={`${sliderClass} mt-2`}
              onChange={(event) =>
                onUpdateDefaults({ strokeWidth: Number(event.target.value) })
              }
            />
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              {defaults.strokeWidth}px
            </p>
          </div>

          <div className="rounded-xl border border-slate-200/90 bg-white/80 p-3 dark:border-slate-700 dark:bg-slate-900/65">
            <p className={panelFieldLabelClass}>Prompt Inspiration</p>
            <ul className="mt-2 space-y-1 text-xs text-slate-600 dark:text-slate-300">
              {MOTION_PLACEHOLDERS.map((item) => (
                <li
                  key={item}
                  className="rounded-md bg-slate-50 px-2 py-1 dark:bg-slate-800/70"
                >
                  {item}
                </li>
              ))}
            </ul>
          </div>
        </div>
      ) : (
        <div className="space-y-3 overflow-y-auto">
          <div className="rounded-xl border border-slate-200/90 bg-white/80 p-3 dark:border-slate-700 dark:bg-slate-900/65">
            <p className={panelFieldLabelClass}>Color</p>
            <div className="mt-2 flex items-center gap-2">
              <input
                type="color"
                value={single?.color ?? defaults.color}
                onChange={(event) => {
                  const color = event.target.value
                  onUpdateSelected((annotation) => ({ ...annotation, color }))
                }}
                className="h-8 w-10 cursor-pointer rounded border border-slate-300 bg-transparent"
              />
              <input
                value={single?.color ?? defaults.color}
                onChange={(event) => {
                  const color = event.target.value
                  onUpdateSelected((annotation) => ({ ...annotation, color }))
                }}
                className="w-full rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs dark:border-slate-600 dark:bg-slate-800"
              />
            </div>
          </div>

          <div className="rounded-xl border border-slate-200/90 bg-white/80 p-3 dark:border-slate-700 dark:bg-slate-900/65">
            <p className={panelFieldLabelClass}>Opacity</p>
            <input
              type="range"
              min={0.1}
              max={1}
              step={0.05}
              value={single?.opacity ?? 1}
              className={`${sliderClass} mt-2`}
              onChange={(event) => {
                const opacity = Number(event.target.value)
                onUpdateSelected((annotation) => ({ ...annotation, opacity }))
              }}
            />
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              {Math.round((single?.opacity ?? 1) * 100)}%
            </p>
          </div>

          {single?.type === 'text' ? (
            <>
              <div className="rounded-xl border border-slate-200/90 bg-white/80 p-3 dark:border-slate-700 dark:bg-slate-900/65">
                <p className={panelFieldLabelClass}>Label Text</p>
                <textarea
                  value={single.text}
                  onChange={(event) => {
                    const text = event.target.value
                    onUpdateSelected((annotation) =>
                      annotation.type === 'text'
                        ? { ...annotation, text }
                        : annotation,
                    )
                  }}
                  rows={3}
                  className="mt-2 w-full resize-none rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-xs dark:border-slate-600 dark:bg-slate-800"
                />
              </div>
              <div className="rounded-xl border border-slate-200/90 bg-white/80 p-3 dark:border-slate-700 dark:bg-slate-900/65">
                <p className={panelFieldLabelClass}>Font Size</p>
                <input
                  type="range"
                  min={10}
                  max={96}
                  value={single.fontSize}
                  className={`${sliderClass} mt-2`}
                  onChange={(event) => {
                    const fontSize = Number(event.target.value)
                    onUpdateSelected((annotation) =>
                      annotation.type === 'text'
                        ? { ...annotation, fontSize }
                        : annotation,
                    )
                  }}
                />
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  {single.fontSize}px
                </p>
              </div>
              <div className="rounded-xl border border-slate-200/90 bg-white/80 p-3 dark:border-slate-700 dark:bg-slate-900/65">
                <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-600 dark:text-slate-300">
                  <input
                    type="checkbox"
                    checked={single.hasBackground}
                    onChange={(event) =>
                      onUpdateSelected((annotation) =>
                        annotation.type === 'text'
                          ? { ...annotation, hasBackground: event.target.checked }
                          : annotation,
                      )
                    }
                    className="accent-cyan-600"
                  />
                  Background label
                </label>
                {single.hasBackground ? (
                  <input
                    type="text"
                    value={single.backgroundColor}
                    onChange={(event) =>
                      onUpdateSelected((annotation) =>
                        annotation.type === 'text'
                          ? { ...annotation, backgroundColor: event.target.value }
                          : annotation,
                      )
                    }
                    className="mt-2 w-full rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs dark:border-slate-600 dark:bg-slate-800"
                  />
                ) : null}
              </div>
            </>
          ) : null}

          {single?.type === 'arrow' ? (
            <>
              <div className="rounded-xl border border-slate-200/90 bg-white/80 p-3 dark:border-slate-700 dark:bg-slate-900/65">
                <p className={panelFieldLabelClass}>Line Width</p>
                <input
                  type="range"
                  min={1}
                  max={18}
                  value={single.strokeWidth}
                  className={`${sliderClass} mt-2`}
                  onChange={(event) => {
                    const strokeWidth = Number(event.target.value)
                    onUpdateSelected((annotation) =>
                      annotation.type === 'arrow'
                        ? { ...annotation, strokeWidth }
                        : annotation,
                    )
                  }}
                />
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  {single.strokeWidth}px
                </p>
              </div>
              <div className="rounded-xl border border-slate-200/90 bg-white/80 p-3 dark:border-slate-700 dark:bg-slate-900/65">
                <p className={panelFieldLabelClass}>Arrowhead Size</p>
                <input
                  type="range"
                  min={6}
                  max={40}
                  value={single.arrowHeadSize}
                  className={`${sliderClass} mt-2`}
                  onChange={(event) => {
                    const arrowHeadSize = Number(event.target.value)
                    onUpdateSelected((annotation) =>
                      annotation.type === 'arrow'
                        ? { ...annotation, arrowHeadSize }
                        : annotation,
                    )
                  }}
                />
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  {single.arrowHeadSize}px
                </p>
              </div>
            </>
          ) : null}

          {single?.type === 'box' ? (
            <>
              <div className="rounded-xl border border-slate-200/90 bg-white/80 p-3 dark:border-slate-700 dark:bg-slate-900/65">
                <p className={panelFieldLabelClass}>Region Label</p>
                <input
                  value={single.label}
                  onChange={(event) => {
                    const label = event.target.value
                    onUpdateSelected((annotation) =>
                      annotation.type === 'box' ? { ...annotation, label } : annotation,
                    )
                  }}
                  className="mt-2 w-full rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs dark:border-slate-600 dark:bg-slate-800"
                  placeholder="Area stays still"
                />
              </div>
              <div className="rounded-xl border border-slate-200/90 bg-white/80 p-3 dark:border-slate-700 dark:bg-slate-900/65">
                <p className={panelFieldLabelClass}>Border Width</p>
                <input
                  type="range"
                  min={1}
                  max={16}
                  value={single.strokeWidth}
                  className={`${sliderClass} mt-2`}
                  onChange={(event) => {
                    const strokeWidth = Number(event.target.value)
                    onUpdateSelected((annotation) =>
                      annotation.type === 'box'
                        ? { ...annotation, strokeWidth }
                        : annotation,
                    )
                  }}
                />
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  {single.strokeWidth}px
                </p>
              </div>
              <div className="rounded-xl border border-slate-200/90 bg-white/80 p-3 dark:border-slate-700 dark:bg-slate-900/65">
                <p className={panelFieldLabelClass}>Fill (RGBA)</p>
                <input
                  value={single.fill}
                  onChange={(event) =>
                    onUpdateSelected((annotation) =>
                      annotation.type === 'box'
                        ? { ...annotation, fill: event.target.value }
                        : annotation,
                    )
                  }
                  className="mt-2 w-full rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs dark:border-slate-600 dark:bg-slate-800"
                />
              </div>
            </>
          ) : null}

          {single?.type === 'pin' ? (
            <>
              <div className="rounded-xl border border-slate-200/90 bg-white/80 p-3 dark:border-slate-700 dark:bg-slate-900/65">
                <p className={panelFieldLabelClass}>Pin Note</p>
                <textarea
                  value={single.note}
                  onChange={(event) => {
                    const note = event.target.value
                    onUpdateSelected((annotation) =>
                      annotation.type === 'pin' ? { ...annotation, note } : annotation,
                    )
                  }}
                  rows={3}
                  className="mt-2 w-full resize-none rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-xs dark:border-slate-600 dark:bg-slate-800"
                  placeholder="Left arm raises"
                />
              </div>
              <div className="rounded-xl border border-slate-200/90 bg-white/80 p-3 dark:border-slate-700 dark:bg-slate-900/65">
                <p className={panelFieldLabelClass}>Pin Size</p>
                <input
                  type="range"
                  min={6}
                  max={28}
                  value={single.size}
                  className={`${sliderClass} mt-2`}
                  onChange={(event) => {
                    const size = Number(event.target.value)
                    onUpdateSelected((annotation) =>
                      annotation.type === 'pin' ? { ...annotation, size } : annotation,
                    )
                  }}
                />
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  {single.size}px
                </p>
              </div>
            </>
          ) : null}

          {single?.type === 'draw' ? (
            <div className="rounded-xl border border-slate-200/90 bg-white/80 p-3 dark:border-slate-700 dark:bg-slate-900/65">
              <p className={panelFieldLabelClass}>Stroke Width</p>
              <input
                type="range"
                min={1}
                max={20}
                value={single.strokeWidth}
                className={`${sliderClass} mt-2`}
                onChange={(event) => {
                  const strokeWidth = Number(event.target.value)
                  onUpdateSelected((annotation) =>
                    annotation.type === 'draw'
                      ? { ...annotation, strokeWidth }
                      : annotation,
                  )
                }}
              />
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                {single.strokeWidth}px
              </p>
            </div>
          ) : null}

          <div className="rounded-xl border border-slate-200/90 bg-white/80 p-3 dark:border-slate-700 dark:bg-slate-900/65">
            <p className={panelFieldLabelClass}>Layer Order</p>
            <div className="mt-2 grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => onLayerAction('bring-forward')}
                className="inline-flex items-center justify-center gap-1 rounded-lg border border-slate-200 px-2 py-1 text-xs text-slate-600 transition hover:border-slate-300 hover:bg-slate-50 dark:border-slate-600 dark:text-slate-300 dark:hover:border-slate-500 dark:hover:bg-slate-800"
              >
                <ChevronUp size={13} />
                Forward
              </button>
              <button
                type="button"
                onClick={() => onLayerAction('send-backward')}
                className="inline-flex items-center justify-center gap-1 rounded-lg border border-slate-200 px-2 py-1 text-xs text-slate-600 transition hover:border-slate-300 hover:bg-slate-50 dark:border-slate-600 dark:text-slate-300 dark:hover:border-slate-500 dark:hover:bg-slate-800"
              >
                <ChevronDown size={13} />
                Backward
              </button>
              <button
                type="button"
                onClick={() => onLayerAction('bring-front')}
                className="inline-flex items-center justify-center gap-1 rounded-lg border border-slate-200 px-2 py-1 text-xs text-slate-600 transition hover:border-slate-300 hover:bg-slate-50 dark:border-slate-600 dark:text-slate-300 dark:hover:border-slate-500 dark:hover:bg-slate-800"
              >
                <BringToFront size={13} />
                Front
              </button>
              <button
                type="button"
                onClick={() => onLayerAction('send-back')}
                className="inline-flex items-center justify-center gap-1 rounded-lg border border-slate-200 px-2 py-1 text-xs text-slate-600 transition hover:border-slate-300 hover:bg-slate-50 dark:border-slate-600 dark:text-slate-300 dark:hover:border-slate-500 dark:hover:bg-slate-800"
              >
                <SendToBack size={13} />
                Back
              </button>
            </div>
          </div>

          <button
            type="button"
            onClick={onDeleteSelected}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-rose-300/80 bg-rose-500/10 px-3 py-2 text-xs font-semibold text-rose-700 transition hover:bg-rose-500/20 dark:border-rose-400/40 dark:bg-rose-400/10 dark:text-rose-200"
          >
            <Trash2 size={14} />
            Delete Selected
          </button>
        </div>
      )}

      <div className="mt-auto space-y-2">
        <button
          type="button"
          onClick={onClearAll}
          disabled={!hasImage}
          className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-slate-300/80 bg-white/70 px-3 py-2 text-xs font-semibold text-slate-600 transition hover:border-slate-400 hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-600 dark:bg-slate-900/70 dark:text-slate-300 dark:hover:border-slate-500 dark:hover:bg-slate-800/70"
        >
          <Layers size={14} />
          Clear All Annotations
        </button>
        <button
          type="button"
          onClick={onExportOriginal}
          disabled={!hasImage}
          className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-slate-300/80 bg-white/70 px-3 py-2 text-xs font-semibold text-slate-600 transition hover:border-slate-400 hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-600 dark:bg-slate-900/70 dark:text-slate-300 dark:hover:border-slate-500 dark:hover:bg-slate-800/70"
        >
          <Download size={14} />
          Export Original
        </button>
      </div>
    </aside>
  )
}

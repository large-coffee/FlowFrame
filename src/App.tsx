import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { DEFAULT_TOOL_DEFAULTS } from './constants'
import { EmptyState } from './components/EmptyState'
import { PropertiesPanel } from './components/PropertiesPanel'
import { StatusBar } from './components/StatusBar'
import { ToolSidebar } from './components/ToolSidebar'
import { TopToolbar } from './components/TopToolbar'
import {
  WorkspaceCanvas,
  type WorkspaceCanvasHandle,
} from './components/WorkspaceCanvas'
import { useAnnotationHistory } from './hooks/useAnnotationHistory'
import type { Annotation, Point, ToolType } from './types/annotations'
import type { ImageAsset, ThemeMode, ToolDefaults } from './types/project'
import {
  duplicateAnnotations,
  getNextPinNumber,
  nudgeAnnotation,
} from './utils/annotationHelpers'
import { deepClone } from './utils/clone'
import { exportAnnotatedPng, exportOriginalImage } from './utils/export'
import { applyLayerAction, type LayerAction } from './utils/layerOrder'
import {
  clearStoredProject,
  loadProjectFromStorage,
  saveProjectToStorage,
} from './utils/storage'

const isEditableTarget = (target: EventTarget | null): boolean => {
  if (!(target instanceof HTMLElement)) {
    return false
  }

  return (
    target.tagName === 'INPUT' ||
    target.tagName === 'TEXTAREA' ||
    target.isContentEditable
  )
}

const readFileAsDataUrl = (file: File): Promise<string> =>
  new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result))
    reader.onerror = reject
    reader.readAsDataURL(file)
  })

const getImageDimensions = (
  dataUrl: string,
): Promise<{ width: number; height: number }> =>
  new Promise((resolve, reject) => {
    const image = new window.Image()
    image.onload = () => resolve({ width: image.width, height: image.height })
    image.onerror = reject
    image.src = dataUrl
  })

function App() {
  const initialProject = useMemo(() => loadProjectFromStorage(), [])
  const initialTheme: ThemeMode = useMemo(() => {
    if (initialProject?.theme) {
      return initialProject.theme
    }

    return window.matchMedia('(prefers-color-scheme: dark)').matches
      ? 'dark'
      : 'light'
  }, [initialProject?.theme])

  const workspaceRef = useRef<WorkspaceCanvasHandle | null>(null)
  const fileInputRef = useRef<HTMLInputElement | null>(null)
  const [theme, setTheme] = useState<ThemeMode>(initialTheme)
  const [image, setImage] = useState<ImageAsset | null>(initialProject?.image ?? null)
  const [activeTool, setActiveTool] = useState<ToolType>('select')
  const [selectedIds, setSelectedIds] = useState<string[]>([])
  const [editingTextId, setEditingTextId] = useState<string | null>(null)
  const [defaults, setDefaults] = useState<ToolDefaults>(DEFAULT_TOOL_DEFAULTS)
  const [nextPinNumber, setNextPinNumber] = useState(
    initialProject?.nextPinNumber ??
      getNextPinNumber(initialProject?.annotations ?? []),
  )
  const [cursor, setCursor] = useState<Point | null>(null)
  const [zoom, setZoom] = useState(1)
  const [clipboard, setClipboard] = useState<Annotation[]>([])

  const {
    annotations,
    setAnnotations,
    undo,
    redo,
    reset,
    canUndo,
    canRedo,
  } = useAnnotationHistory(initialProject?.annotations ?? [])

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark')
  }, [theme])

  useEffect(() => {
    const timer = window.setTimeout(() => {
      saveProjectToStorage({
        version: 1,
        image,
        annotations,
        nextPinNumber,
        theme,
      })
    }, 250)

    return () => window.clearTimeout(timer)
  }, [annotations, image, nextPinNumber, theme])

  const effectiveSelectedIds = useMemo(() => {
    const existing = new Set(annotations.map((annotation) => annotation.id))
    return selectedIds.filter((id) => existing.has(id))
  }, [annotations, selectedIds])

  const selected = useMemo(() => {
    const selectedSet = new Set(effectiveSelectedIds)
    return annotations.filter((annotation) => selectedSet.has(annotation.id))
  }, [annotations, effectiveSelectedIds])

  const createAnnotation = useCallback(
    (annotation: Annotation) => {
      setAnnotations((current) => [...current, annotation])
      if (annotation.type === 'pin') {
        setNextPinNumber((current) => Math.max(current, annotation.number + 1))
      }
    },
    [setAnnotations],
  )

  const updateSelected = useCallback(
    (updater: (annotation: Annotation) => Annotation) => {
      if (effectiveSelectedIds.length === 0) {
        return
      }
      const selectedSet = new Set(effectiveSelectedIds)
      setAnnotations((current) =>
        current.map((annotation) =>
          selectedSet.has(annotation.id) ? updater(annotation) : annotation,
        ),
      )
    },
    [effectiveSelectedIds, setAnnotations],
  )

  const deleteSelected = useCallback(() => {
    if (effectiveSelectedIds.length === 0) {
      return
    }
    const selectedSet = new Set(effectiveSelectedIds)
    setAnnotations((current) =>
      current.filter((annotation) => !selectedSet.has(annotation.id)),
    )
    setSelectedIds([])
  }, [effectiveSelectedIds, setAnnotations])

  const clearAllAnnotations = useCallback(() => {
    if (annotations.length === 0) {
      return
    }
    if (!window.confirm('Clear all annotations from the current project?')) {
      return
    }
    setAnnotations([])
    setSelectedIds([])
    setEditingTextId(null)
  }, [annotations.length, setAnnotations])

  const applyLayer = useCallback(
    (action: LayerAction) => {
      if (effectiveSelectedIds.length === 0) {
        return
      }
      setAnnotations((current) =>
        applyLayerAction(current, effectiveSelectedIds, action),
      )
    },
    [effectiveSelectedIds, setAnnotations],
  )

  const commitTextEdit = useCallback(
    (id: string, text: string) => {
      setAnnotations((current) =>
        current.map((annotation) =>
          annotation.id === id && annotation.type === 'text'
            ? { ...annotation, text }
            : annotation,
        ),
      )
      setEditingTextId(null)
    },
    [setAnnotations],
  )

  const exportPng = useCallback(async () => {
    if (!image) {
      return
    }
    try {
      const filename = `${image.name.replace(/\.[^.]+$/, '') || 'project'}-annotated.png`
      await exportAnnotatedPng(image, annotations, filename)
    } catch (error) {
      console.error(error)
      window.alert('Unable to export PNG. Please try again.')
    }
  }, [annotations, image])

  const exportCleanImage = useCallback(() => {
    if (!image) {
      return
    }
    exportOriginalImage(
      image,
      `${image.name.replace(/\.[^.]+$/, '') || 'project'}-original.png`,
    )
  }, [image])

  const newProject = useCallback(() => {
    if (
      (annotations.length > 0 || image) &&
      !window.confirm('Start a new project and discard current changes?')
    ) {
      return
    }
    setImage(null)
    setActiveTool('select')
    setSelectedIds([])
    setEditingTextId(null)
    setClipboard([])
    setNextPinNumber(1)
    reset([])
    clearStoredProject()
  }, [annotations.length, image, reset])

  const handleFilePicked = useCallback(async (file: File) => {
    const supported = ['image/png', 'image/jpeg', 'image/webp']
    if (!supported.includes(file.type)) {
      window.alert('Please upload a PNG, JPG, or WEBP image.')
      return
    }

    const replacingExisting = image !== null || annotations.length > 0
    if (
      replacingExisting &&
      !window.confirm('Replace current project image and annotations?')
    ) {
      return
    }

    try {
      const dataUrl = await readFileAsDataUrl(file)
      const dimensions = await getImageDimensions(dataUrl)
      setImage({
        name: file.name,
        dataUrl,
        width: dimensions.width,
        height: dimensions.height,
      })
      setActiveTool('select')
      setSelectedIds([])
      setEditingTextId(null)
      setClipboard([])
      setNextPinNumber(1)
      reset([])
    } catch (error) {
      console.error(error)
      window.alert('Image upload failed. Please try another file.')
    }
  }, [annotations.length, image, reset])

  const triggerUpload = useCallback(() => {
    fileInputRef.current?.click()
  }, [])

  const copySelected = useCallback(() => {
    if (selected.length === 0) {
      return
    }
    setClipboard(deepClone(selected))
  }, [selected])

  const pasteClipboard = useCallback(() => {
    if (clipboard.length === 0) {
      return
    }
    const result = duplicateAnnotations(clipboard, nextPinNumber)
    setAnnotations((current) => [...current, ...result.duplicated])
    setSelectedIds(result.duplicated.map((annotation) => annotation.id))
    setNextPinNumber(result.nextPinNumber)
  }, [clipboard, nextPinNumber, setAnnotations])

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (editingTextId) {
        if (event.key === 'Escape') {
          event.preventDefault()
          setEditingTextId(null)
        }
        return
      }

      if (isEditableTarget(event.target)) {
        return
      }

      const isModifier = event.metaKey || event.ctrlKey
      const lower = event.key.toLowerCase()

      if (isModifier && lower === 'z' && !event.shiftKey) {
        event.preventDefault()
        undo()
        return
      }
      if (
        (isModifier && lower === 'y') ||
        (isModifier && event.shiftKey && lower === 'z')
      ) {
        event.preventDefault()
        redo()
        return
      }
      if (isModifier && lower === 'c') {
        event.preventDefault()
        copySelected()
        return
      }
      if (isModifier && lower === 'v') {
        event.preventDefault()
        pasteClipboard()
        return
      }

      if (event.key === 'Delete' || event.key === 'Backspace') {
        event.preventDefault()
        deleteSelected()
        return
      }

      if (event.key === 'Escape') {
        event.preventDefault()
        setActiveTool('select')
        setSelectedIds([])
        return
      }

      if (event.key.startsWith('Arrow') && effectiveSelectedIds.length > 0) {
        event.preventDefault()
        const delta = event.shiftKey ? 10 : 1
        const dx = event.key === 'ArrowLeft' ? -delta : event.key === 'ArrowRight' ? delta : 0
        const dy = event.key === 'ArrowUp' ? -delta : event.key === 'ArrowDown' ? delta : 0
        const selectedSet = new Set(effectiveSelectedIds)
        setAnnotations((current) =>
          current.map((annotation) =>
            selectedSet.has(annotation.id) ? nudgeAnnotation(annotation, dx, dy) : annotation,
          ),
        )
        return
      }

      if (!isModifier && !event.altKey) {
        if (lower === 'v') setActiveTool('select')
        if (lower === 't') setActiveTool('text')
        if (lower === 'a') setActiveTool('arrow')
        if (lower === 'b') setActiveTool('box')
        if (lower === 'p') setActiveTool('pin')
        if (lower === 'd') setActiveTool('draw')
      }
    }

    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [
    copySelected,
    deleteSelected,
    editingTextId,
    pasteClipboard,
    redo,
    effectiveSelectedIds,
    setAnnotations,
    undo,
  ])

  return (
    <div className="h-full px-3 py-3 md:px-4 md:py-4">
      <input
        ref={fileInputRef}
        type="file"
        accept=".png,.jpg,.jpeg,.webp,image/png,image/jpeg,image/webp"
        className="hidden"
        onChange={(event) => {
          const file = event.target.files?.[0]
          if (file) {
            void handleFilePicked(file)
          }
          event.currentTarget.value = ''
        }}
      />

      <div className="mx-auto flex h-full max-w-[1760px] flex-col gap-3">
        <TopToolbar
          activeTool={activeTool}
          canUndo={canUndo}
          canRedo={canRedo}
          hasImage={image !== null}
          theme={theme}
          onUploadClick={triggerUpload}
          onToolChange={setActiveTool}
          onUndo={undo}
          onRedo={redo}
          onFit={() => workspaceRef.current?.fitToScreen()}
          onResetZoom={() => workspaceRef.current?.resetZoom()}
          onZoomIn={() => workspaceRef.current?.zoomIn()}
          onZoomOut={() => workspaceRef.current?.zoomOut()}
          onExportPng={() => void exportPng()}
          onNewProject={newProject}
          onThemeToggle={() =>
            setTheme((current) => (current === 'dark' ? 'light' : 'dark'))
          }
        />

        <div className="grid min-h-0 flex-1 gap-3 lg:grid-cols-[220px_minmax(0,1fr)_320px]">
          <div className="min-h-[220px] lg:min-h-0">
            <ToolSidebar
              activeTool={activeTool}
              hasImage={image !== null}
              onToolChange={setActiveTool}
            />
          </div>

          <main className="panel min-h-[460px] p-3 lg:min-h-0">
            {image ? (
              <WorkspaceCanvas
                ref={workspaceRef}
                image={image}
                annotations={annotations}
                selectedIds={effectiveSelectedIds}
                activeTool={activeTool}
                defaults={defaults}
                nextPinNumber={nextPinNumber}
                onCreateAnnotation={createAnnotation}
                onUpdateAnnotations={setAnnotations}
                onSelectIds={setSelectedIds}
                onRequestTextEdit={(id) => setEditingTextId(id)}
                onCommitTextEdit={commitTextEdit}
                onCancelTextEdit={() => setEditingTextId(null)}
                editingTextId={editingTextId}
                onCursorPositionChange={setCursor}
                onZoomChange={setZoom}
              />
            ) : (
              <EmptyState onUploadClick={triggerUpload} />
            )}
          </main>

          <div className="min-h-[220px] lg:min-h-0">
            <PropertiesPanel
              selected={selected}
              defaults={defaults}
              hasImage={image !== null}
              onUpdateDefaults={(patch) =>
                setDefaults((current) => ({ ...current, ...patch }))
              }
              onUpdateSelected={updateSelected}
              onDeleteSelected={deleteSelected}
              onLayerAction={applyLayer}
              onClearAll={clearAllAnnotations}
              onExportOriginal={exportCleanImage}
            />
          </div>
        </div>

        <StatusBar
          zoom={zoom}
          cursor={cursor}
          annotationCount={annotations.length}
          selectedCount={effectiveSelectedIds.length}
        />
      </div>
    </div>
  )
}

export default App

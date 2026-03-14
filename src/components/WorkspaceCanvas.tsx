import Konva from 'konva'
import type { KonvaEventObject } from 'konva/lib/Node'
import {
  forwardRef,
  useCallback,
  useEffect,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
} from 'react'
import {
  Arrow,
  Circle,
  Group,
  Image as KonvaImage,
  Layer,
  Line,
  Rect,
  Stage,
  Text,
  Transformer,
} from 'react-konva'
import { MAX_ZOOM, MIN_ZOOM, ZOOM_STEP } from '../constants'
import type {
  Annotation,
  ArrowAnnotation,
  BoxAnnotation,
  DrawAnnotation,
  Point,
  TextAnnotation,
  ToolType,
} from '../types/annotations'
import { isTextAnnotation, isTransformableAnnotation } from '../types/annotations'
import type { ImageAsset, ToolDefaults } from '../types/project'
import { createId } from '../utils/ids'

type AnnotationUpdater =
  | Annotation[]
  | ((annotations: Annotation[]) => Annotation[])

interface SetOptions {
  record?: boolean
}

interface WorkspaceCanvasProps {
  image: ImageAsset | null
  annotations: Annotation[]
  selectedIds: string[]
  activeTool: ToolType
  defaults: ToolDefaults
  nextPinNumber: number
  onCreateAnnotation: (annotation: Annotation) => void
  onUpdateAnnotations: (updater: AnnotationUpdater, options?: SetOptions) => void
  onSelectIds: (ids: string[]) => void
  onRequestTextEdit: (id: string) => void
  onCommitTextEdit: (id: string, text: string) => void
  onCancelTextEdit: () => void
  editingTextId: string | null
  onCursorPositionChange: (point: Point | null) => void
  onZoomChange: (zoom: number) => void
}

export interface WorkspaceCanvasHandle {
  fitToScreen: () => void
  resetZoom: () => void
  zoomIn: () => void
  zoomOut: () => void
}

interface ViewState {
  x: number
  y: number
  scale: number
}

const editableTarget = (target: EventTarget | null): boolean => {
  if (!(target instanceof HTMLElement)) {
    return false
  }
  return (
    target.tagName === 'INPUT' ||
    target.tagName === 'TEXTAREA' ||
    target.isContentEditable
  )
}

const inBounds = (point: Point, image: ImageAsset | null): boolean =>
  !!image &&
  point.x >= 0 &&
  point.y >= 0 &&
  point.x <= image.width &&
  point.y <= image.height

const normalizeBox = (annotation: BoxAnnotation): BoxAnnotation => ({
  ...annotation,
  x: annotation.width >= 0 ? annotation.x : annotation.x + annotation.width,
  y: annotation.height >= 0 ? annotation.y : annotation.y + annotation.height,
  width: Math.abs(annotation.width),
  height: Math.abs(annotation.height),
})

const estimateTextWidth = (text: string, fontSize: number): number =>
  Math.max(32, text.length * fontSize * 0.58)

export const WorkspaceCanvas = forwardRef<WorkspaceCanvasHandle, WorkspaceCanvasProps>(
  (
    {
      image,
      annotations,
      selectedIds,
      activeTool,
      defaults,
      nextPinNumber,
      onCreateAnnotation,
      onUpdateAnnotations,
      onSelectIds,
      onRequestTextEdit,
      onCommitTextEdit,
      onCancelTextEdit,
      editingTextId,
      onCursorPositionChange,
      onZoomChange,
    },
    ref,
  ) => {
    const stageRef = useRef<Konva.Stage | null>(null)
    const transformerRef = useRef<Konva.Transformer | null>(null)
    const shapeRefs = useRef<Map<string, Konva.Node>>(new Map())
    const containerRef = useRef<HTMLDivElement | null>(null)
    const textareaRef = useRef<HTMLTextAreaElement | null>(null)
    const fitMarker = useRef<string | null>(null)
    const [container, setContainer] = useState({ width: 0, height: 0 })
    const [view, setView] = useState<ViewState>({ x: 0, y: 0, scale: 1 })
    const [spacePressed, setSpacePressed] = useState(false)
    const [middlePanning, setMiddlePanning] = useState(false)
    const [canvasImage, setCanvasImage] = useState<HTMLImageElement | null>(null)
    const [draft, setDraft] = useState<Annotation | null>(null)

    const panning = spacePressed || middlePanning

    useEffect(() => {
      onZoomChange(view.scale)
    }, [onZoomChange, view.scale])

    useEffect(() => {
      if (!image) {
        fitMarker.current = null
        return
      }
      const nextImage = new window.Image()
      nextImage.onload = () => setCanvasImage(nextImage)
      nextImage.src = image.dataUrl
    }, [image])

    useEffect(() => {
      const node = containerRef.current
      if (!node) {
        return
      }
      const observer = new ResizeObserver(() => {
        setContainer({ width: node.clientWidth, height: node.clientHeight })
      })
      observer.observe(node)
      setContainer({ width: node.clientWidth, height: node.clientHeight })
      return () => observer.disconnect()
    }, [])

    const fitToScreen = useCallback(() => {
      if (!image || container.width === 0 || container.height === 0) {
        return
      }
      const padding = 64
      const scale = Math.max(
        MIN_ZOOM,
        Math.min(
          MAX_ZOOM,
          Math.min(
            (container.width - padding) / image.width,
            (container.height - padding) / image.height,
          ),
        ),
      )
      setView({
        scale,
        x: (container.width - image.width * scale) / 2,
        y: (container.height - image.height * scale) / 2,
      })
    }, [container.height, container.width, image])

    const resetZoom = useCallback(() => {
      if (!image) {
        return
      }
      setView({
        scale: 1,
        x: (container.width - image.width) / 2,
        y: (container.height - image.height) / 2,
      })
    }, [container.height, container.width, image])

    const zoomAt = useCallback((screenPoint: Point, targetScale: number) => {
      setView((current) => {
        const scale = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, targetScale))
        const local = {
          x: (screenPoint.x - current.x) / current.scale,
          y: (screenPoint.y - current.y) / current.scale,
        }
        return {
          scale,
          x: screenPoint.x - local.x * scale,
          y: screenPoint.y - local.y * scale,
        }
      })
    }, [])

    const zoomIn = useCallback(() => {
      zoomAt(
        { x: container.width / 2, y: container.height / 2 },
        view.scale * ZOOM_STEP,
      )
    }, [container.height, container.width, view.scale, zoomAt])

    const zoomOut = useCallback(() => {
      zoomAt(
        { x: container.width / 2, y: container.height / 2 },
        view.scale / ZOOM_STEP,
      )
    }, [container.height, container.width, view.scale, zoomAt])

    useImperativeHandle(
      ref,
      () => ({
        fitToScreen,
        resetZoom,
        zoomIn,
        zoomOut,
      }),
      [fitToScreen, resetZoom, zoomIn, zoomOut],
    )

    useEffect(() => {
      if (!image || container.width === 0 || container.height === 0) {
        return
      }
      if (fitMarker.current === image.dataUrl) {
        return
      }
      const frame = window.requestAnimationFrame(() => {
        fitToScreen()
        fitMarker.current = image.dataUrl
      })
      return () => window.cancelAnimationFrame(frame)
    }, [container.height, container.width, fitToScreen, image])

    useEffect(() => {
      const onKeyDown = (event: KeyboardEvent) => {
        if (event.code === 'Space' && !editableTarget(event.target)) {
          event.preventDefault()
          setSpacePressed(true)
        }
      }
      const onKeyUp = (event: KeyboardEvent) => {
        if (event.code === 'Space') {
          setSpacePressed(false)
        }
      }
      window.addEventListener('keydown', onKeyDown)
      window.addEventListener('keyup', onKeyUp)
      return () => {
        window.removeEventListener('keydown', onKeyDown)
        window.removeEventListener('keyup', onKeyUp)
      }
    }, [])

    const pointer = useCallback((): Point | null => {
      const stage = stageRef.current
      if (!stage) {
        return null
      }
      const pos = stage.getPointerPosition()
      if (!pos) {
        return null
      }
      return {
        x: (pos.x - view.x) / view.scale,
        y: (pos.y - view.y) / view.scale,
      }
    }, [view.scale, view.x, view.y])

    const updateOne = useCallback(
      (id: string, updater: (annotation: Annotation) => Annotation, options?: SetOptions) => {
        onUpdateAnnotations(
          (current) =>
            current.map((annotation) =>
              annotation.id === id ? updater(annotation) : annotation,
            ),
          options,
        )
      },
      [onUpdateAnnotations],
    )

    const handleShapeSelect = useCallback(
      (event: KonvaEventObject<MouseEvent>, id: string) => {
        if (activeTool !== 'select') {
          return
        }
        event.cancelBubble = true
        if (event.evt.shiftKey) {
          if (selectedIds.includes(id)) {
            onSelectIds(selectedIds.filter((item) => item !== id))
          } else {
            onSelectIds([...selectedIds, id])
          }
          return
        }
        onSelectIds([id])
      },
      [activeTool, onSelectIds, selectedIds],
    )

    const commitDraft = useCallback(() => {
      if (!draft) {
        return
      }
      if (draft.type === 'box') {
        const box = normalizeBox(draft)
        if (box.width > 4 && box.height > 4) {
          onCreateAnnotation(box)
          onSelectIds([box.id])
        }
      } else if (draft.type === 'arrow') {
        if (Math.hypot(draft.dx, draft.dy) > 8) {
          onCreateAnnotation(draft)
          onSelectIds([draft.id])
        }
      } else if (draft.type === 'draw') {
        if (draft.points.length > 3) {
          onCreateAnnotation(draft)
          onSelectIds([draft.id])
        }
      }
      setDraft(null)
    }, [draft, onCreateAnnotation, onSelectIds])

    const beginToolPlacement = useCallback(
      (pointOnStage: Point) => {
        const now = Date.now()
        if (activeTool === 'text') {
          const annotation: TextAnnotation = {
            id: createId('text'),
            type: 'text',
            x: pointOnStage.x,
            y: pointOnStage.y,
            text: 'Motion note',
            fontSize: defaults.fontSize,
            hasBackground: defaults.textBackground,
            backgroundColor: defaults.textBackgroundColor,
            color: defaults.color,
            opacity: defaults.opacity,
            createdAt: now,
          }
          onCreateAnnotation(annotation)
          onSelectIds([annotation.id])
          onRequestTextEdit(annotation.id)
          return
        }
        if (activeTool === 'pin') {
          const pin: Annotation = {
            id: createId('pin'),
            type: 'pin',
            x: pointOnStage.x,
            y: pointOnStage.y,
            number: nextPinNumber,
            note: '',
            size: defaults.pinSize,
            fontSize: 13,
            color: defaults.color,
            opacity: defaults.opacity,
            createdAt: now,
          }
          onCreateAnnotation(pin)
          onSelectIds([pin.id])
          return
        }
        if (activeTool === 'arrow') {
          const annotation: ArrowAnnotation = {
            id: createId('arrow'),
            type: 'arrow',
            x: pointOnStage.x,
            y: pointOnStage.y,
            dx: 0,
            dy: 0,
            strokeWidth: defaults.strokeWidth,
            arrowHeadSize: defaults.arrowHeadSize,
            color: defaults.color,
            opacity: defaults.opacity,
            createdAt: now,
          }
          setDraft(annotation)
          return
        }
        if (activeTool === 'box') {
          const annotation: BoxAnnotation = {
            id: createId('box'),
            type: 'box',
            x: pointOnStage.x,
            y: pointOnStage.y,
            width: 0,
            height: 0,
            strokeWidth: defaults.strokeWidth,
            fill: defaults.boxFill,
            label: '',
            fontSize: Math.max(12, defaults.fontSize - 4),
            color: defaults.color,
            opacity: defaults.opacity,
            createdAt: now,
          }
          setDraft(annotation)
          return
        }
        if (activeTool === 'draw') {
          const annotation: DrawAnnotation = {
            id: createId('draw'),
            type: 'draw',
            points: [pointOnStage.x, pointOnStage.y],
            strokeWidth: defaults.strokeWidth,
            color: defaults.color,
            opacity: defaults.opacity,
            createdAt: now,
          }
          setDraft(annotation)
        }
      },
      [activeTool, defaults, nextPinNumber, onCreateAnnotation, onRequestTextEdit, onSelectIds],
    )

    const onStageMouseDown = useCallback(
      (event: KonvaEventObject<MouseEvent>) => {
        if (event.evt.button === 1) {
          event.evt.preventDefault()
          setMiddlePanning(true)
          return
        }
        if (!image || panning) {
          return
        }
        const pointOnStage = pointer()
        if (!pointOnStage) {
          return
        }
        const onBackground =
          event.target === event.target.getStage() ||
          event.target.name() === 'workspace-image' ||
          event.target.name() === 'workspace-bg'

        if (activeTool === 'select') {
          if (onBackground && !event.evt.shiftKey) {
            onSelectIds([])
          }
          return
        }
        if (!inBounds(pointOnStage, image)) {
          return
        }
        beginToolPlacement(pointOnStage)
      },
      [activeTool, beginToolPlacement, image, onSelectIds, panning, pointer],
    )

    const onStageMouseMove = useCallback(() => {
      const pointOnStage = pointer()
      onCursorPositionChange(pointOnStage)
      if (!pointOnStage || !draft) {
        return
      }
      if (draft.type === 'box') {
        setDraft({
          ...draft,
          width: pointOnStage.x - draft.x,
          height: pointOnStage.y - draft.y,
        })
      } else if (draft.type === 'arrow') {
        setDraft({
          ...draft,
          dx: pointOnStage.x - draft.x,
          dy: pointOnStage.y - draft.y,
        })
      } else if (draft.type === 'draw') {
        const points = draft.points
        const lastX = points[points.length - 2]
        const lastY = points[points.length - 1]
        if (Math.hypot(pointOnStage.x - lastX, pointOnStage.y - lastY) > 1.2) {
          setDraft({ ...draft, points: [...points, pointOnStage.x, pointOnStage.y] })
        }
      }
    }, [draft, onCursorPositionChange, pointer])

    const onStageMouseUp = useCallback(
      (event: KonvaEventObject<MouseEvent>) => {
        if (event.evt.button === 1) {
          setMiddlePanning(false)
          return
        }
        commitDraft()
      },
      [commitDraft],
    )

    const onWheel = useCallback(
      (event: KonvaEventObject<WheelEvent>) => {
        event.evt.preventDefault()
        const stage = stageRef.current
        if (!stage) {
          return
        }
        const screenPoint = stage.getPointerPosition()
        if (!screenPoint) {
          return
        }
        const direction = event.evt.deltaY < 0 ? 1 : -1
        zoomAt(
          screenPoint,
          direction > 0 ? view.scale * ZOOM_STEP : view.scale / ZOOM_STEP,
        )
      },
      [view.scale, zoomAt],
    )

    const editing = useMemo(() => {
      if (!editingTextId) {
        return null
      }
      const match = annotations.find((item) => item.id === editingTextId)
      return match && isTextAnnotation(match) ? match : null
    }, [annotations, editingTextId])

    const editingId = editing?.id

    useEffect(() => {
      if (!editingId) {
        return
      }
      requestAnimationFrame(() => {
        textareaRef.current?.focus()
        textareaRef.current?.select()
      })
    }, [editingId])

    const commitText = useCallback(() => {
      if (!editing) {
        return
      }
      const value = textareaRef.current?.value ?? editing.text
      onCommitTextEdit(editing.id, value.trim() || 'Motion note')
    }, [editing, onCommitTextEdit])

    const editorStyle = useMemo(() => {
      if (!editing) {
        return null
      }
      return {
        left: view.x + editing.x * view.scale,
        top: view.y + editing.y * view.scale,
        width: Math.max(
          180,
          estimateTextWidth(editing.text || 'Motion note', editing.fontSize) * view.scale +
            30,
        ),
        fontSize: Math.max(12, editing.fontSize * view.scale),
        color: editing.color,
      }
    }, [editing, view.scale, view.x, view.y])

    const transformTarget = useMemo(() => {
      if (activeTool !== 'select' || selectedIds.length !== 1) {
        return null
      }
      const annotation = annotations.find((item) => item.id === selectedIds[0])
      if (!annotation || !isTransformableAnnotation(annotation)) {
        return null
      }
      return annotation.id
    }, [activeTool, annotations, selectedIds])

    useEffect(() => {
      const transformer = transformerRef.current
      if (!transformer) {
        return
      }
      if (!transformTarget) {
        transformer.nodes([])
        transformer.getLayer()?.batchDraw()
        return
      }
      const node = shapeRefs.current.get(transformTarget)
      transformer.nodes(node ? [node] : [])
      transformer.getLayer()?.batchDraw()
    }, [annotations, transformTarget])

    const setShapeRef = (id: string) => (node: Konva.Node | null) => {
      if (node) {
        shapeRefs.current.set(id, node)
      } else {
        shapeRefs.current.delete(id)
      }
    }

    const renderAnnotation = (annotation: Annotation) => {
      const selected = selectedIds.includes(annotation.id)
      const draggable = activeTool === 'select' && !annotation.locked

      if (annotation.type === 'text') {
        const text = annotation.text.trim() || 'Motion note'
        const width = estimateTextWidth(text, annotation.fontSize)
        const height = annotation.fontSize * 1.3
        return (
          <Group
            key={annotation.id}
            x={annotation.x}
            y={annotation.y}
            draggable={draggable}
            onMouseDown={(event) => handleShapeSelect(event, annotation.id)}
            onClick={(event) => handleShapeSelect(event, annotation.id)}
            onDblClick={(event) => {
              handleShapeSelect(event, annotation.id)
              onRequestTextEdit(annotation.id)
            }}
            onDragEnd={(event) => {
              updateOne(annotation.id, (current) =>
                current.type === 'text'
                  ? { ...current, x: event.target.x(), y: event.target.y() }
                  : current,
              )
            }}
          >
            {annotation.hasBackground ? (
              <Rect
                x={-8}
                y={-6}
                width={width + 16}
                height={height + 12}
                fill={annotation.backgroundColor}
                cornerRadius={7}
              />
            ) : null}
            <Text
              text={text}
              fontSize={annotation.fontSize}
              fill={annotation.color}
              opacity={annotation.opacity}
              fontFamily="Space Grotesk"
            />
            {selected ? (
              <Rect
                x={-10}
                y={-8}
                width={width + 20}
                height={height + 16}
                stroke="#22d3ee"
                strokeWidth={1}
                dash={[6, 4]}
                cornerRadius={9}
              />
            ) : null}
          </Group>
        )
      }

      if (annotation.type === 'arrow') {
        return (
          <Group key={annotation.id}>
            <Arrow
              x={annotation.x}
              y={annotation.y}
              points={[0, 0, annotation.dx, annotation.dy]}
              stroke={annotation.color}
              fill={annotation.color}
              strokeWidth={annotation.strokeWidth}
              pointerLength={annotation.arrowHeadSize}
              pointerWidth={annotation.arrowHeadSize}
              opacity={annotation.opacity}
              draggable={draggable}
              onMouseDown={(event) => handleShapeSelect(event, annotation.id)}
              onClick={(event) => handleShapeSelect(event, annotation.id)}
              onDragEnd={(event) => {
                updateOne(annotation.id, (current) =>
                  current.type === 'arrow'
                    ? { ...current, x: event.target.x(), y: event.target.y() }
                    : current,
                )
              }}
            />
            {selected && activeTool === 'select' ? (
              <>
                <Circle
                  x={annotation.x}
                  y={annotation.y}
                  radius={6}
                  fill="#ffffff"
                  stroke="#0ea5e9"
                  strokeWidth={2}
                  draggable
                  onMouseDown={(event) => {
                    event.cancelBubble = true
                  }}
                  onDragMove={(event) => {
                    const x = event.target.x()
                    const y = event.target.y()
                    const endX = annotation.x + annotation.dx
                    const endY = annotation.y + annotation.dy
                    updateOne(
                      annotation.id,
                      (current) =>
                        current.type === 'arrow'
                          ? { ...current, x, y, dx: endX - x, dy: endY - y }
                          : current,
                      { record: false },
                    )
                  }}
                  onDragEnd={(event) => {
                    const x = event.target.x()
                    const y = event.target.y()
                    const endX = annotation.x + annotation.dx
                    const endY = annotation.y + annotation.dy
                    updateOne(annotation.id, (current) =>
                      current.type === 'arrow'
                        ? { ...current, x, y, dx: endX - x, dy: endY - y }
                        : current,
                    )
                  }}
                />
                <Circle
                  x={annotation.x + annotation.dx}
                  y={annotation.y + annotation.dy}
                  radius={6}
                  fill="#ffffff"
                  stroke="#0ea5e9"
                  strokeWidth={2}
                  draggable
                  onMouseDown={(event) => {
                    event.cancelBubble = true
                  }}
                  onDragMove={(event) => {
                    const x = event.target.x()
                    const y = event.target.y()
                    updateOne(
                      annotation.id,
                      (current) =>
                        current.type === 'arrow'
                          ? { ...current, dx: x - current.x, dy: y - current.y }
                          : current,
                      { record: false },
                    )
                  }}
                  onDragEnd={(event) => {
                    const x = event.target.x()
                    const y = event.target.y()
                    updateOne(annotation.id, (current) =>
                      current.type === 'arrow'
                        ? { ...current, dx: x - current.x, dy: y - current.y }
                        : current,
                    )
                  }}
                />
              </>
            ) : null}
          </Group>
        )
      }

      if (annotation.type === 'box') {
        return (
          <Group key={annotation.id}>
            <Rect
              ref={setShapeRef(annotation.id)}
              x={annotation.x}
              y={annotation.y}
              width={annotation.width}
              height={annotation.height}
              fill={annotation.fill}
              stroke={annotation.color}
              strokeWidth={annotation.strokeWidth}
              opacity={annotation.opacity}
              dash={selected ? [6, 4] : []}
              draggable={draggable}
              onMouseDown={(event) => handleShapeSelect(event, annotation.id)}
              onClick={(event) => handleShapeSelect(event, annotation.id)}
              onDragEnd={(event) => {
                updateOne(annotation.id, (current) =>
                  current.type === 'box'
                    ? { ...current, x: event.target.x(), y: event.target.y() }
                    : current,
                )
              }}
              onTransformEnd={(event) => {
                const node = event.target as Konva.Rect
                const width = Math.max(8, node.width() * node.scaleX())
                const height = Math.max(8, node.height() * node.scaleY())
                node.scaleX(1)
                node.scaleY(1)
                updateOne(annotation.id, (current) =>
                  current.type === 'box'
                    ? { ...current, x: node.x(), y: node.y(), width, height }
                    : current,
                )
              }}
            />
            {annotation.label.trim() ? (
              <Group x={annotation.x + 4} y={annotation.y - annotation.fontSize - 12}>
                <Rect
                  width={estimateTextWidth(annotation.label, annotation.fontSize) + 14}
                  height={annotation.fontSize + 12}
                  fill="rgba(15,23,42,0.72)"
                  cornerRadius={6}
                />
                <Text
                  x={7}
                  y={5}
                  text={annotation.label}
                  fill="#f8fafc"
                  fontSize={annotation.fontSize}
                  fontFamily="Plus Jakarta Sans"
                />
              </Group>
            ) : null}
          </Group>
        )
      }

      if (annotation.type === 'pin') {
        return (
          <Group
            key={annotation.id}
            x={annotation.x}
            y={annotation.y}
            draggable={draggable}
            onMouseDown={(event) => handleShapeSelect(event, annotation.id)}
            onClick={(event) => handleShapeSelect(event, annotation.id)}
            onDragEnd={(event) => {
              updateOne(annotation.id, (current) =>
                current.type === 'pin'
                  ? { ...current, x: event.target.x(), y: event.target.y() }
                  : current,
              )
            }}
          >
            <Circle radius={annotation.size} fill={annotation.color} opacity={annotation.opacity} />
            <Text
              y={-annotation.fontSize * 0.52}
              width={annotation.size * 2}
              align="center"
              text={String(annotation.number)}
              fill="#ffffff"
              fontFamily="Space Grotesk"
              fontSize={annotation.fontSize - 2}
            />
            {annotation.note.trim() ? (
              <Text
                x={annotation.size + 8}
                y={-annotation.fontSize}
                text={annotation.note}
                fill={annotation.color}
                fontSize={annotation.fontSize}
              />
            ) : null}
          </Group>
        )
      }

      if (annotation.type === 'draw') {
        return (
          <Line
            key={annotation.id}
            points={annotation.points}
            stroke={annotation.color}
            strokeWidth={annotation.strokeWidth}
            opacity={annotation.opacity}
            lineCap="round"
            lineJoin="round"
            draggable={draggable}
            onMouseDown={(event) => handleShapeSelect(event, annotation.id)}
            onClick={(event) => handleShapeSelect(event, annotation.id)}
            onDragEnd={(event) => {
              const node = event.target as Konva.Line
              const dx = node.x()
              const dy = node.y()
              node.position({ x: 0, y: 0 })
              updateOne(annotation.id, (current) =>
                current.type === 'draw'
                  ? {
                      ...current,
                      points: current.points.map((value, index) =>
                        index % 2 === 0 ? value + dx : value + dy,
                      ),
                    }
                  : current,
              )
            }}
          />
        )
      }

      return null
    }

    const cursor = middlePanning
      ? 'grabbing'
      : spacePressed
        ? 'grab'
        : activeTool === 'text'
          ? 'text'
          : activeTool === 'select'
            ? 'default'
            : 'crosshair'

    return (
      <div
        ref={containerRef}
        className="relative h-full w-full overflow-hidden rounded-2xl border border-slate-200/80 bg-soft-grid bg-[size:18px_18px] bg-slate-50 dark:border-slate-700/80 dark:bg-slate-900"
        style={{ cursor }}
      >
        {container.width > 0 && container.height > 0 ? (
          <Stage
            ref={stageRef}
            width={container.width}
            height={container.height}
            x={view.x}
            y={view.y}
            scaleX={view.scale}
            scaleY={view.scale}
            draggable={panning}
            onWheel={onWheel}
            onMouseDown={onStageMouseDown}
            onMouseMove={onStageMouseMove}
            onMouseUp={onStageMouseUp}
            onMouseLeave={() => {
              onCursorPositionChange(null)
              setMiddlePanning(false)
            }}
            onDragMove={(event) => {
              if (!panning) {
                return
              }
              setView((current) => ({
                ...current,
                x: event.target.x(),
                y: event.target.y(),
              }))
            }}
            onDragEnd={(event) => {
              if (!panning) {
                return
              }
              setView((current) => ({
                ...current,
                x: event.target.x(),
                y: event.target.y(),
              }))
            }}
          >
            <Layer listening={false}>
              {image ? (
                <Rect
                  name="workspace-bg"
                  x={0}
                  y={0}
                  width={image.width}
                  height={image.height}
                  fill="#0f1724"
                  opacity={0.16}
                />
              ) : null}
              {canvasImage && image ? (
                <KonvaImage
                  name="workspace-image"
                  image={canvasImage}
                  x={0}
                  y={0}
                  width={image.width}
                  height={image.height}
                />
              ) : null}
            </Layer>

            <Layer>
              {annotations
                .filter((annotation) => !annotation.hidden)
                .map((annotation) => renderAnnotation(annotation))}

              {draft?.type === 'arrow' ? (
                <Arrow
                  x={draft.x}
                  y={draft.y}
                  points={[0, 0, draft.dx, draft.dy]}
                  stroke={draft.color}
                  fill={draft.color}
                  strokeWidth={draft.strokeWidth}
                  pointerLength={draft.arrowHeadSize}
                  pointerWidth={draft.arrowHeadSize}
                  dash={[5, 4]}
                />
              ) : null}

              {draft?.type === 'box' ? (
                <Rect
                  x={draft.width >= 0 ? draft.x : draft.x + draft.width}
                  y={draft.height >= 0 ? draft.y : draft.y + draft.height}
                  width={Math.abs(draft.width)}
                  height={Math.abs(draft.height)}
                  fill={draft.fill}
                  stroke={draft.color}
                  strokeWidth={draft.strokeWidth}
                  dash={[6, 4]}
                />
              ) : null}

              {draft?.type === 'draw' ? (
                <Line
                  points={draft.points}
                  stroke={draft.color}
                  strokeWidth={draft.strokeWidth}
                  lineCap="round"
                  lineJoin="round"
                />
              ) : null}
            </Layer>

            <Layer>
              <Transformer
                ref={transformerRef}
                borderStroke="#0ea5e9"
                borderDash={[5, 5]}
                anchorStroke="#0ea5e9"
                anchorFill="#ffffff"
                anchorSize={8}
                rotateEnabled={false}
                ignoreStroke
              />
            </Layer>
          </Stage>
        ) : null}

        {editing && editorStyle ? (
          <textarea
            key={editing.id}
            ref={textareaRef}
            defaultValue={editing.text}
            style={editorStyle}
            onBlur={commitText}
            onKeyDown={(event) => {
              if (event.key === 'Enter' && !event.shiftKey) {
                event.preventDefault()
                commitText()
              }
              if (event.key === 'Escape') {
                event.preventDefault()
                onCancelTextEdit()
              }
            }}
            className="absolute z-10 min-h-[44px] rounded-lg border border-cyan-400 bg-white/96 px-2 py-1 text-sm shadow-lg outline-none ring-cyan-400/40 focus:ring-2 dark:bg-slate-900/95"
          />
        ) : null}
      </div>
    )
  },
)

WorkspaceCanvas.displayName = 'WorkspaceCanvas'

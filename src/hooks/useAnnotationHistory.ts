import { useRef, useState } from 'react'
import type { Annotation } from '../types/annotations'
import { deepClone } from '../utils/clone'

type AnnotationUpdater =
  | Annotation[]
  | ((current: Annotation[]) => Annotation[])

interface SetOptions {
  record?: boolean
}

interface HistoryMeta {
  canUndo: boolean
  canRedo: boolean
}

const getNextValue = (
  updater: AnnotationUpdater,
  current: Annotation[],
): Annotation[] =>
  typeof updater === 'function'
    ? (updater as (current: Annotation[]) => Annotation[])(current)
    : updater

export const useAnnotationHistory = (initialValue: Annotation[] = []) => {
  const initial = deepClone(initialValue)
  const annotationsRef = useRef<Annotation[]>(initial)
  const historyRef = useRef<Annotation[][]>([deepClone(initial)])
  const cursorRef = useRef(0)
  const [annotations, setAnnotations] = useState<Annotation[]>(initial)
  const [meta, setMeta] = useState<HistoryMeta>({ canUndo: false, canRedo: false })

  const syncMeta = () => {
    setMeta({
      canUndo: cursorRef.current > 0,
      canRedo: cursorRef.current < historyRef.current.length - 1,
    })
  }

  const apply = (updater: AnnotationUpdater, options?: SetOptions) => {
    const next = deepClone(getNextValue(updater, annotationsRef.current))
    annotationsRef.current = next
    setAnnotations(next)

    if (options?.record !== false) {
      historyRef.current = historyRef.current.slice(0, cursorRef.current + 1)
      historyRef.current.push(deepClone(next))
      cursorRef.current = historyRef.current.length - 1
    }

    syncMeta()
  }

  const undo = () => {
    if (cursorRef.current === 0) {
      return
    }

    cursorRef.current -= 1
    const snapshot = deepClone(historyRef.current[cursorRef.current])
    annotationsRef.current = snapshot
    setAnnotations(snapshot)
    syncMeta()
  }

  const redo = () => {
    if (cursorRef.current >= historyRef.current.length - 1) {
      return
    }

    cursorRef.current += 1
    const snapshot = deepClone(historyRef.current[cursorRef.current])
    annotationsRef.current = snapshot
    setAnnotations(snapshot)
    syncMeta()
  }

  const reset = (nextValue: Annotation[]) => {
    const snapshot = deepClone(nextValue)
    annotationsRef.current = snapshot
    historyRef.current = [deepClone(snapshot)]
    cursorRef.current = 0
    setAnnotations(snapshot)
    syncMeta()
  }

  return {
    annotations,
    setAnnotations: apply,
    undo,
    redo,
    reset,
    canUndo: meta.canUndo,
    canRedo: meta.canRedo,
  }
}

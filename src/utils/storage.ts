import { STORAGE_KEY } from '../constants'
import type { PersistedProject } from '../types/project'

export const loadProjectFromStorage = (): PersistedProject | null => {
  if (typeof window === 'undefined') {
    return null
  }

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) {
      return null
    }

    const parsed = JSON.parse(raw) as PersistedProject
    if (parsed.version !== 1) {
      return null
    }

    return parsed
  } catch {
    return null
  }
}

export const saveProjectToStorage = (project: PersistedProject): void => {
  if (typeof window === 'undefined') {
    return
  }

  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(project))
  } catch {
    // LocalStorage can fail in private mode or when size limits are exceeded.
  }
}

export const clearStoredProject = (): void => {
  if (typeof window === 'undefined') {
    return
  }

  window.localStorage.removeItem(STORAGE_KEY)
}

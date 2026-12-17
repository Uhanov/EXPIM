import seed from './seed.json'
import { calculateFIFO } from '../domain/fifo.ts'
import { validateState } from '../domain/validation.ts'
import type { AppState } from '../domain/types.ts'

const STORAGE_KEY = 'expim.analytics.state.v1'

function copyState(value: unknown): AppState {
  validateState(value)
  const copy = structuredClone(value)
  calculateFIFO(copy)
  return copy
}

function browserStorage(): Storage {
  if (typeof window === 'undefined' || !window.localStorage) {
    throw new Error('Локальное хранилище недоступно в этом браузере.')
  }
  return window.localStorage
}

export function loadState(): AppState {
  const storage = browserStorage()
  const saved = storage.getItem(STORAGE_KEY)
  if (saved !== null) {
    let parsed: unknown
    try {
      parsed = JSON.parse(saved)
    } catch {
      throw new Error('Сохранённые данные повреждены. Проверьте их или восстановите демоданные.')
    }
    try {
      return copyState(parsed)
    } catch (error) {
      const message = error instanceof Error ? error.message : 'неизвестная ошибка'
      throw new Error(`Сохранённые данные не прошли проверку: ${message}`)
    }
  }
  const initial = copyState(seed)
  storage.setItem(STORAGE_KEY, JSON.stringify(initial))
  return initial
}

export function persistState(candidate: AppState): AppState {
  const next = copyState(candidate)
  browserStorage().setItem(STORAGE_KEY, JSON.stringify(next))
  return next
}

export function restoreSeed(): AppState {
  return persistState(copyState(seed))
}

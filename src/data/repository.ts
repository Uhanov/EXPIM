import seed from './seed.json'
import { calculateFIFO } from '../domain/fifo.ts'
import { validateState } from '../domain/validation.ts'
import type { AppState } from '../domain/types.ts'

const STORAGE_KEY = 'expim.analytics.state.v1'
const PREVIOUS_DEMO_RECEIPT_IDS = new Set(['receipt-a-1', 'receipt-b-1', 'receipt-a-2', 'receipt-b-2'])
const PREVIOUS_DEMO_SALE_IDS = new Set([
  'sale-a-ozon-1', 'sale-b-wb-1', 'sale-a-ozon-2', 'sale-b-wb-2',
  'sale-a-ozon-3', 'sale-b-wb-3', 'sale-a-ozon-4',
])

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

function isPreviousDemo(state: AppState) {
  return state.receipts.length === PREVIOUS_DEMO_RECEIPT_IDS.size
    && state.sales.length === PREVIOUS_DEMO_SALE_IDS.size
    && state.receipts.every(receipt => PREVIOUS_DEMO_RECEIPT_IDS.has(receipt.id))
    && state.sales.every(sale => PREVIOUS_DEMO_SALE_IDS.has(sale.id))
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
      const savedState = copyState(parsed)
      if (isPreviousDemo(savedState)) {
        const updatedSeed = copyState(seed)
        try {
          storage.setItem(STORAGE_KEY, JSON.stringify(updatedSeed))
        } catch {
          return savedState
        }
        return updatedSeed
      }
      return savedState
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

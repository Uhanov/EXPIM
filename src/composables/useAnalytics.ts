import { computed, shallowRef } from 'vue'
import { buildReport } from '../domain/analytics.ts'
import { calculateFIFO } from '../domain/fifo.ts'
import type { AppState, Period, Receipt, Report, Sale } from '../domain/types.ts'
import { loadState, persistState, restoreSeed } from '../data/repository.ts'

const state = shallowRef<AppState | null>(null)
const DEFAULT_PERIOD: Period = { from: '2026-12-01', to: '2026-12-07' }
const period = shallowRef<Period>({ ...DEFAULT_PERIOD })
const issue = shallowRef('')
const loading = shallowRef(true)
const ledger = computed(() => state.value ? calculateFIFO(state.value) : null)
const report = computed<Report | null>(() => ledger.value ? buildReport(ledger.value, period.value) : null)
let initializationTimer: number | undefined

function initialize() {
  if (state.value || issue.value || initializationTimer !== undefined) return
  initializationTimer = window.setTimeout(() => {
    initializationTimer = undefined
    try {
      state.value = loadState()
    } catch (error) {
      issue.value = error instanceof Error ? error.message : 'Не удалось загрузить данные.'
    } finally {
      loading.value = false
    }
  }, 1000)
}

function commit(next: AppState) {
  const saved = persistState(next)
  state.value = saved
}

function addReceipt(receipt: Receipt) {
  if (!state.value) throw new Error('Сначала восстановите данные приложения.')
  commit({ ...state.value, receipts: [...state.value.receipts, receipt] })
}

function addSale(sale: Sale) {
  if (!state.value) throw new Error('Сначала восстановите данные приложения.')
  commit({ ...state.value, sales: [...state.value.sales, sale] })
}

function reset() {
  if (initializationTimer !== undefined) {
    window.clearTimeout(initializationTimer)
    initializationTimer = undefined
  }
  const saved = restoreSeed()
  state.value = saved
  period.value = { ...DEFAULT_PERIOD }
  issue.value = ''
  loading.value = false
}

export function useAnalytics() {
  initialize()
  return { state, period, ledger, report, issue, loading, addReceipt, addSale, reset }
}

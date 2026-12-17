import assert from 'node:assert/strict'
import seed from '../src/data/seed.json' with { type: 'json' }
import { calculateFIFO } from '../src/domain/fifo.ts'
import { buildReport } from '../src/domain/analytics.ts'

// 1. Контрольный отчёт из PDF и списание из двух партий.
const ledger = calculateFIFO(seed)
const report = buildReport(ledger, { from: '2026-12-01', to: '2026-12-07' })
const { quantity, operations, revenue, cost, expenses, profit, margin } = report.totals
assert.deepEqual([quantity, operations, revenue, cost, expenses, profit, margin?.toFixed(2)],
  [5, 3, 690000, 400000, 129000, 161000, '23.33'])
assert.equal(report.byDay.length, 3)
assert.deepEqual(report.sales[0]!.allocations.map(a => [a.receiptId, a.quantity, a.totalCost]),
  [[seed.receipts[0]!.id, 1, 80000], [seed.receipts[1]!.id, 1, 100000]])
assert.deepEqual(report.inventory.map(item => [item.quantity, item.value]), [[1, 100000], [3, 180000]])
assert.deepEqual([report.stockQuantity, report.stockValue], [4, 280000])

// 2. Продажи до периода влияют на FIFO, продажи после периода не меняют остатки.
const day = buildReport(ledger, { from: '2026-12-06', to: '2026-12-06' })
assert.equal(day.totals.cost, 100000)
assert.deepEqual(day.inventory.map(item => [item.quantity, item.value]), [[1, 100000], [5, 300000]])

// 3. Продажа сверх доступного остатка отклоняется на дату операции.
const original = structuredClone(seed)
const backdated = { ...seed.sales[2]!, id: 'backdated', quantity: 4 }
assert.throws(() => calculateFIFO({ ...seed, sales: [...seed.sales, backdated] }), /Недостаточно товара.*07\.12\.2026/)
assert.deepEqual(seed, original)
console.log('Пройдено 3 проверки: отчёт и FIFO, период, отказ при дефиците.')

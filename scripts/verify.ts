import assert from 'node:assert/strict'
import seed from '../src/data/seed.json' with { type: 'json' }
import { calculateFIFO } from '../src/domain/fifo.ts'
import { buildReport } from '../src/domain/analytics.ts'

// 1. Контрольный отчёт и списание из двух партий.
const ledger = calculateFIFO(seed)
const report = buildReport(ledger, { from: '2026-12-01', to: '2026-12-07' })
const { quantity, operations, revenue, cost, expenses, profit, margin } = report.totals
assert.deepEqual([quantity, operations, revenue, cost, expenses, profit, margin?.toFixed(2)],
  [7, 7, 995000, 530000, 283000, 182000, '18.29'])
assert.equal(report.byDay.length, 7)
assert.deepEqual(report.sales[0]!.allocations.map(a => [a.receiptId, a.quantity, a.totalCost]),
  [[seed.receipts[0]!.id, 1, 80000]])
assert.deepEqual(report.inventory.map(item => [item.quantity, item.value]), [[2, 200000], [2, 120000]])
assert.deepEqual([report.stockQuantity, report.stockValue], [4, 320000])

// 2. Продажи до периода влияют на FIFO, продажи после периода не меняют остатки.
const day = buildReport(ledger, { from: '2026-12-06', to: '2026-12-06' })
assert.equal(day.totals.cost, 60000)
assert.deepEqual(day.inventory.map(item => [item.quantity, item.value]), [[3, 300000], [2, 120000]])

// 3. На дату новой продажи товара хватает, но для следующей продажи возникнет дефицит.
const original = structuredClone(seed)
const backdated = { ...seed.sales[0]!, id: 'backdated', date: '2026-12-06', quantity: 3 }
assert.throws(() => calculateFIFO({ ...seed, sales: [...seed.sales, backdated] }), /Недостаточно товара.*07\.12\.2026/)
assert.deepEqual(seed, original)
console.log('Пройдено 3 проверки: отчёт и FIFO, период, отказ при дефиците.')

import type { FIFOAllocation, Ledger, Receipt } from './types.ts'
import { validateState } from './validation.ts'

export function margin(profit: number, revenue: number) {
  return revenue ? (profit / revenue) * 100 : null
}

function chronological(a: { date: string }, b: { date: string }) {
  return a.date.localeCompare(b.date)
}

function safe(value: number) {
  if (!Number.isSafeInteger(value)) throw new Error('Итог выходит за пределы точного расчёта. Уменьшите сумму или количество.')
  return value
}

export function calculateFIFO(input: unknown): Ledger {
  validateState(input)
  const receipts = input.receipts.map(row => ({ ...row, totalCost: row.quantity * row.unitCost })).sort(chronological)
  const queues = new Map<string, { lots: Receipt[]; head: number }>()
  for (const product of input.products) queues.set(product.id, { lots: [], head: 0 })

  // Все слагаемые неотрицательны. Ограничиваем суммы по истории до выбора любого периода.
  let units = 0
  let purchases = 0
  for (const receipt of receipts) {
    units = safe(units + receipt.quantity)
    purchases = safe(purchases + receipt.totalCost)
    queues.get(receipt.productId)!.lots.push({ ...receipt })
  }

  let totalRevenue = 0
  let totalSpending = 0
  const sales = [...input.sales].sort(chronological).map(sale => {
    const queue = queues.get(sale.productId)!
    const allocations: FIFOAllocation[] = []
    let remaining = sale.quantity
    let cost = 0
    while (remaining > 0) {
      const lot = queue.lots[queue.head]
      if (!lot || lot.date > sale.date) {
        const name = input.products.find(p => p.id === sale.productId)!.name
        const date = sale.date.split('-').reverse().join('.')
        throw new Error(`Недостаточно товара «${name}» для продажи ${date}. Не хватает ${remaining} шт.`)
      }
      const quantity = Math.min(remaining, lot.quantity)
      const totalCost = quantity * lot.unitCost
      allocations.push({
        saleId: sale.id, receiptId: lot.id, receiptDate: lot.date, quantity, unitCost: lot.unitCost, totalCost,
      })
      cost += totalCost
      lot.quantity -= quantity
      remaining -= quantity
      if (!lot.quantity) queue.head++
    }

    const revenue = sale.unitPrice * sale.quantity
    const expenses = sale.commission + sale.logistics + sale.advertising
    totalRevenue = safe(totalRevenue + revenue)
    totalSpending = safe(totalSpending + cost + expenses)
    const profit = revenue - cost - expenses
    return { ...sale, allocations, cost, revenue, expenses, profit, margin: margin(profit, revenue) }
  })
  return { state: input, receipts, sales }
}

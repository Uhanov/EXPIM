import { margin } from './fifo.ts'
import type { CalculatedSale, InventoryItem, Ledger, Period, Report, Totals } from './types.ts'
import { isValidDate } from './validation.ts'

function sumSales(rows: CalculatedSale[]): Totals {
  const result: Totals = {
    operations: rows.length, quantity: 0, revenue: 0, cost: 0, expenses: 0, profit: 0,
    commission: 0, logistics: 0, advertising: 0, margin: null,
  }
  for (const row of rows) {
    result.quantity += row.quantity
    result.revenue += row.revenue
    result.cost += row.cost
    result.expenses += row.expenses
    result.commission += row.commission
    result.logistics += row.logistics
    result.advertising += row.advertising
    result.profit += row.profit
  }
  result.margin = margin(result.profit, result.revenue)
  return result
}

function grouped<K extends 'date' | 'marketplace' | 'productId'>(rows: CalculatedSale[], key: K) {
  const groups = new Map<CalculatedSale[K], CalculatedSale[]>()
  for (const row of rows) {
    const group = groups.get(row[key]) ?? []
    group.push(row)
    groups.set(row[key], group)
  }
  return [...groups]
}

function closingInventory(ledger: Ledger, to: string) {
  const stock = new Map<string, InventoryItem>()
  for (const { id } of ledger.state.products) stock.set(id, { productId: id, quantity: 0, value: 0, batches: [] })
  const used = new Map<string, number>()
  for (const sale of ledger.sales) {
    if (sale.date > to) break
    for (const { receiptId, quantity } of sale.allocations) {
      used.set(receiptId, (used.get(receiptId) ?? 0) + quantity)
    }
  }
  for (const receipt of ledger.receipts) {
    const { id, productId, date, unitCost } = receipt
    if (date > to) break
    const quantity = receipt.quantity - (used.get(id) ?? 0)
    if (!quantity) continue
    const item = stock.get(productId)!
    const value = quantity * unitCost
    item.quantity += quantity
    item.value += value
    item.batches.push({ receiptId: id, date, quantity, unitCost, value })
  }
  return [...stock.values()]
}

export function buildReport(ledger: Ledger, { from, to }: Period): Report {
  if (!isValidDate(from) || !isValidDate(to) || from > to) throw new Error('Укажите корректный период.')
  const inPeriod = (row: { date: string }) => row.date >= from && row.date <= to
  const sales = ledger.sales.filter(inPeriod)
  const receipts = ledger.receipts.filter(inPeriod)
  const inventory = closingInventory(ledger, to)
  return {
    sales, receipts, inventory,
    totals: sumSales(sales),
    byProduct: grouped(sales, 'productId').map(([productId, rows]) => ({
      productId, marketplaces: [...new Set(rows.map(row => row.marketplace))], ...sumSales(rows),
    })),
    byMarketplace: grouped(sales, 'marketplace').map(([marketplace, rows]) => ({ marketplace, ...sumSales(rows) })),
    byDay: grouped(sales, 'date').map(([date, rows]) => ({ date, ...sumSales(rows) })),
    stockQuantity: inventory.reduce((sum, item) => sum + item.quantity, 0),
    stockValue: inventory.reduce((sum, item) => sum + item.value, 0),
    receiptQuantity: receipts.reduce((sum, row) => sum + row.quantity, 0),
    receiptValue: receipts.reduce((sum, row) => sum + row.totalCost, 0),
  }
}

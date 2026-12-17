import { MARKETS, type AppState } from './types.ts'

export function isValidDate(value: unknown): value is string {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value) || value.startsWith('0000')) return false
  const date = new Date(value + 'T00:00:00Z')
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value
}

function assertAmount(value: unknown): asserts value is number {
  if (typeof value !== 'number' || !Number.isSafeInteger(value) || value < 0) {
    throw new Error('Сумма должна быть неотрицательной и укладываться в допустимый диапазон.')
  }
}

function assertQuantity(value: unknown): asserts value is number {
  if (typeof value !== 'number' || !Number.isSafeInteger(value) || value < 1) {
    throw new Error('Введите целое положительное количество в допустимом диапазоне.')
  }
}

export function parseMoney(text: string): number {
  const parts = /^(\d+)(?:[.,](\d{1,2}))?$/.exec(text.trim())
  if (!parts) throw new Error('Введите сумму в рублях, не более двух знаков после запятой.')
  const amount = Number(parts[1] + (parts[2] ?? '').padEnd(2, '0'))
  assertAmount(amount)
  return amount
}

export function parseQuantity(text: string): number {
  const quantity = /^\d+$/.test(text.trim()) ? Number(text) : NaN
  assertQuantity(quantity)
  return quantity
}

function record(value: unknown): asserts value is Record<string, unknown> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error('Некорректная запись.')
}

function addId(ids: Set<string>, id: unknown) {
  if (typeof id !== 'string' || !id.trim() || ids.has(id)) throw new Error('Неверный или повторный идентификатор.')
  ids.add(id)
}

export function validateState(input: unknown): asserts input is AppState {
  record(input)
  if (input.version !== 1) throw new Error('Неизвестная версия данных.')
  const { products, receipts, sales } = input
  if (!Array.isArray(products) || !products.length || !Array.isArray(receipts) || !Array.isArray(sales)) {
    throw new Error('Проверьте списки товаров, поступлений и продаж.')
  }
  const productIds = new Set<string>()
  for (const product of products) {
    record(product)
    addId(productIds, product.id)
    if (typeof product.name !== 'string' || !product.name.trim()) throw new Error('Нет названия товара.')
  }

  const operationIds = new Set<string>()
  function checkOperation(row: unknown): asserts row is Record<string, unknown> {
    record(row)
    addId(operationIds, row.id)
    if (typeof row.productId !== 'string' || !productIds.has(row.productId)) throw new Error('Неизвестный товар.')
    if (!isValidDate(row.date)) throw new Error('Укажите корректную дату операции.')
    assertQuantity(row.quantity)
  }
  for (const receipt of receipts) {
    checkOperation(receipt)
    assertAmount(receipt.unitCost)
  }
  for (const sale of sales) {
    checkOperation(sale)
    if (typeof sale.marketplace !== 'string' || !Object.hasOwn(MARKETS, sale.marketplace)) {
      throw new Error('Неизвестная площадка.')
    }
    for (const amount of [sale.unitPrice, sale.commission, sale.logistics, sale.advertising]) assertAmount(amount)
  }
}

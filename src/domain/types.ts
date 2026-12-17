export const MARKETS = {
  ozon: { name: 'Ozon', color: 'var(--ozon)' },
  wb: { name: 'WB', color: 'var(--wb)' },
} as const

export type Marketplace = keyof typeof MARKETS
export type Product = { id: string; name: string; imageUrl?: string }
export type Period = { from: string; to: string }

interface Operation {
  id: string
  productId: string
  date: string
  quantity: number
}

export interface Receipt extends Operation {
  unitCost: number
}

interface ExpenseItems {
  commission: number
  logistics: number
  advertising: number
}

export interface Sale extends Operation, ExpenseItems {
  marketplace: Marketplace
  unitPrice: number
}

export interface AppState {
  version: 1
  products: Product[]
  receipts: Receipt[]
  sales: Sale[]
}

export interface FIFOAllocation {
  saleId: string
  receiptId: string
  receiptDate: string
  quantity: number
  unitCost: number
  totalCost: number
}

interface Financials {
  revenue: number
  cost: number
  expenses: number
  profit: number
  margin: number | null
}

export interface Totals extends ExpenseItems, Financials {
  quantity: number
  operations: number
}

export type CalculatedSale = Sale & Financials & { allocations: FIFOAllocation[] }
export type CalculatedReceipt = Receipt & { totalCost: number }
export interface Ledger {
  state: AppState
  receipts: CalculatedReceipt[]
  sales: CalculatedSale[]
}

export interface InventoryItem {
  productId: string
  quantity: number
  value: number
  batches: { receiptId: string; date: string; quantity: number; unitCost: number; value: number }[]
}

export interface Report {
  sales: CalculatedSale[]
  receipts: CalculatedReceipt[]
  totals: Totals
  byProduct: (Totals & { productId: string; marketplaces: Marketplace[] })[]
  byMarketplace: (Totals & { marketplace: Marketplace })[]
  byDay: (Totals & { date: string })[]
  inventory: InventoryItem[]
  stockQuantity: number
  stockValue: number
  receiptQuantity: number
  receiptValue: number
}

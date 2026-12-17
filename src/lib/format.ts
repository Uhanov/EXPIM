const rubles = new Intl.NumberFormat('ru-RU', { style: 'currency', currency: 'RUB', maximumFractionDigits: 2 })
const number = new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 0 })
const percent = new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 1 })
const date = new Intl.DateTimeFormat('ru-RU', { day: '2-digit', month: '2-digit', year: 'numeric', timeZone: 'UTC' })

export const money = (kopecks: number) => rubles.format(kopecks / 100)
export const quantity = (value: number) => `${number.format(value)} шт.`
export const percentLabel = (value: number | null) => value === null ? '—' : `${percent.format(value)}%`
export const shortDate = (value: string) => date.format(new Date(`${value}T00:00:00Z`))

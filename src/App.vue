<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import {
  ArrowDownToLine, ArrowRight, Boxes, ChevronDown, ChevronRight,
  Coins, House, Layers3, Package, Plus, RotateCcw, ShoppingCart, Tag, TrendingUp, Wallet,
} from 'lucide-vue-next'
import type { Receipt, Sale } from './domain/types.ts'
import { MARKETS } from './domain/types.ts'
import { useAnalytics } from './composables/useAnalytics.ts'
import { money, percentLabel, quantity, shortDate } from './lib/format.ts'
import OperationDialog from './components/OperationDialog.vue'
import DatePicker from './components/DatePicker.vue'
import MarketplaceBadge from './components/MarketplaceBadge.vue'
import SalesTable from './components/SalesTable.vue'
import AnalyticsCharts from './components/analytics/AnalyticsCharts.vue'
import { Button } from './components/ui/button'
import { Card } from './components/ui/card'
import { Table } from './components/ui/table'
import { Tabs, TabsList, TabsTrigger } from './components/ui/tabs'

type Section = 'overview' | 'receipts' | 'sales' | 'inventory'
type OperationKind = 'choose' | 'receipt' | 'sale'
const titles: Record<Section, string> = { overview: 'Обзор', receipts: 'Поступления', sales: 'Продажи', inventory: 'Остатки' }
const links: { id: Section; label: string; icon: typeof House }[] = [
  { id: 'overview', label: 'Обзор', icon: House },
  { id: 'receipts', label: 'Поступления', icon: ArrowDownToLine },
  { id: 'sales', label: 'Продажи', icon: ShoppingCart },
  { id: 'inventory', label: 'Остатки', icon: Boxes },
]
const { state, period, report, issue, addReceipt, addSale, reset } = useAnalytics()
const section = ref<Section>('overview')
const dialogOpen = ref(false)
const dialogKind = ref<OperationKind>('choose')
const modalIssue = ref('')
const notice = ref('')
const resultTab = ref<'product' | 'marketplace'>('product')
const openLots = ref<string[]>([])
const fromDraft = ref(period.value.from)
const toDraft = ref(period.value.to)
const periodIssue = ref('')
let noticeTimer = 0

const products = computed(() => state.value?.products ?? [])
const pageTitle = computed(() => titles[section.value])
const currentSales = computed(() => report.value?.sales ?? [])
const totalExpenseShare = computed(() => report.value?.totals.revenue ? report.value.totals.expenses / report.value.totals.revenue * 100 : null)
const marketplaces = computed(() => report.value?.byMarketplace ?? [])
const marketplaceTotal = computed(() => marketplaces.value.reduce((sum, item) => sum + item.quantity, 0))
const daily = computed(() => report.value?.byDay ?? [])
const resultsRows = computed(() => resultTab.value === 'product' ? report.value?.byProduct ?? [] : report.value?.byMarketplace ?? [])
const displayLabel = (row: (typeof resultsRows.value)[number]) => 'productId' in row ? products.value.find(product => product.id === row.productId)?.name ?? 'Товар' : MARKETS[row.marketplace].name
const productMarketplaces = (row: (typeof resultsRows.value)[number]) => 'marketplaces' in row ? row.marketplaces : [row.marketplace]
const hasData = computed(() => !!state.value && !!report.value)
const periodCaption = computed(() => `${shortDate(period.value.from)} — ${shortDate(period.value.to)}`)
const receiptValue = computed(() => report.value?.receiptValue ?? 0)
const receiptQuantity = computed(() => report.value?.receiptQuantity ?? 0)

function parseSection(hash = window.location.hash): Section {
  const value = hash.replace(/^#\/?/, '')
  return value === 'receipts' || value === 'sales' || value === 'inventory' ? value : 'overview'
}
function go(to: Section) {
  section.value = to
  if (window.location.hash !== `#${to}`) window.history.pushState(null, '', `#${to}`)
  window.scrollTo({ top: 0, behavior: 'smooth' })
}
function syncSection() { section.value = parseSection() }
function applyPeriod() {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(fromDraft.value) || !/^\d{4}-\d{2}-\d{2}$/.test(toDraft.value) || fromDraft.value > toDraft.value) {
    periodIssue.value = 'Проверьте даты периода.'
    return
  }
  periodIssue.value = ''
  period.value = { from: fromDraft.value, to: toDraft.value }
}
function setPeriodStart(value: string) {
  fromDraft.value = value
  applyPeriod()
}
function setPeriodEnd(value: string) {
  toDraft.value = value
  applyPeriod()
}
function beginAdd(kind: OperationKind = 'choose') {
  dialogKind.value = kind
  modalIssue.value = ''
  dialogOpen.value = true
}
function beginCurrentAdd() {
  beginAdd(section.value === 'receipts' ? 'receipt' : section.value === 'sales' ? 'sale' : 'choose')
}
function isInPeriod(date: string) {
  return date >= period.value.from && date <= period.value.to
}
function showNotice(message: string) {
  notice.value = message
  window.clearTimeout(noticeTimer)
  noticeTimer = window.setTimeout(() => notice.value = '', 3200)
}
function saveReceipt(value: Receipt) {
  modalIssue.value = ''
  try { addReceipt(value); dialogOpen.value = false; showNotice(isInPeriod(value.date) ? 'Поступление добавлено' : 'Поступление сохранено, но вне выбранного периода') }
  catch (error) { modalIssue.value = error instanceof Error ? error.message : 'Не удалось сохранить поступление.' }
}
function saveSale(value: Sale) {
  modalIssue.value = ''
  try { addSale(value); dialogOpen.value = false; showNotice(isInPeriod(value.date) ? 'Продажа добавлена' : 'Продажа сохранена, но вне выбранного периода') }
  catch (error) { modalIssue.value = error instanceof Error ? error.message : 'Не удалось сохранить продажу.' }
}
function restoreDemo() {
  if (!window.confirm('Восстановить демоданные? Сохранённые операции будут заменены.')) return
  try { reset(); fromDraft.value = period.value.from; toDraft.value = period.value.to; showNotice('Демоданные восстановлены') }
  catch { showNotice('Не удалось сохранить демоданные. Проверьте доступность хранилища.') }
}
function toggleLots(id: string) {
  openLots.value = openLots.value.includes(id) ? openLots.value.filter(value => value !== id) : [...openLots.value, id]
}
function totalResult(row: (typeof resultsRows.value)[number]) {
  return row.profit
}
function handlePopState() { syncSection() }

onMounted(() => {
  section.value = parseSection()
  window.addEventListener('hashchange', syncSection)
  window.addEventListener('popstate', handlePopState)
})
onBeforeUnmount(() => {
  window.removeEventListener('hashchange', syncSection)
  window.removeEventListener('popstate', handlePopState)
  window.clearTimeout(noticeTimer)
})
</script>

<template>
  <div class="app-shell">
    <aside class="sidebar">
      <a class="brand" href="#overview" aria-label="EXPIM — обзор" @click.prevent="go('overview')"><span class="brand-mark"><i></i><i></i><i></i></span><b>EXPIM</b></a>
      <nav class="side-nav" aria-label="Основная навигация">
        <button v-for="link in links" :key="link.id" class="nav-link" :class="{ active: section === link.id }" @click="go(link.id)"><component :is="link.icon" :size="19" :stroke-width="1.8"/><span>{{ link.label }}</span></button>
      </nav>
      <button class="reset-link" @click="restoreDemo"><Layers3 :size="17"/><span>Восстановить демоданные</span></button>
      <div class="sidebar-footer"><span class="avatar">E</span><span>EXPIM</span><ChevronDown :size="16" class="footer-chevron"/></div>
    </aside>

    <main class="main-area">
      <header class="mobile-header"><a class="brand compact" href="#overview" @click.prevent="go('overview')"><span class="brand-mark"><i></i><i></i><i></i></span><b>EXPIM</b></a><div class="mobile-actions"><Button variant="ghost" class="mobile-reset" aria-label="Восстановить демоданные" title="Восстановить демоданные" @click="restoreDemo"><RotateCcw :size="17"/></Button><Button class="button-primary mobile-add" @click="beginCurrentAdd()"><Plus :size="18"/> Добавить</Button></div></header>
      <div v-if="issue" class="recovery-card"><div class="recovery-icon"><Wallet :size="24"/></div><h1>Не удалось открыть данные</h1><p>{{ issue }}</p><p>Данные не сброшены автоматически. Восстановление заменит их демонстрационным набором.</p><button class="button-primary" @click="restoreDemo">Восстановить демоданные</button></div>
      <template v-else-if="hasData">
        <div class="page-heading">
          <div><h1>{{ pageTitle }}</h1><p v-if="section === 'overview'" class="page-subtitle">Продажи, прибыль и товарные остатки</p><p v-else class="page-subtitle">{{ section === 'inventory' ? `Остатки на ${shortDate(period.to)}` : `Операции за ${periodCaption}` }}</p></div>
          <div class="heading-actions">
            <div class="period-control"><DatePicker :model-value="fromDraft" accessible-label="Начало периода" id="period-from" @update:model-value="setPeriodStart"/><span aria-hidden="true">—</span><DatePicker :model-value="toDraft" accessible-label="Конец периода" id="period-to" :show-icon="false" @update:model-value="setPeriodEnd"/></div>
            <Button class="button-primary add-button" @click="beginAdd(section === 'receipts' ? 'receipt' : section === 'sales' ? 'sale' : 'choose')"><Plus :size="18"/> Добавить операцию</Button>
          </div>
        </div>
        <p v-if="periodIssue" class="period-error" role="alert">{{ periodIssue }}</p>

        <template v-if="section === 'overview'">
          <section class="stats-grid" aria-label="Ключевые показатели">
            <Card class="stat-card stat-revenue"><span class="stat-icon purple"><Coins :size="22"/></span><div class="stat-label">Выручка</div><strong>{{ money(report!.totals.revenue) }}</strong><small class="stat-foot green"><TrendingUp :size="14"/> {{ quantity(report!.totals.quantity) }} продано</small><span class="soft-wave"></span></Card>
            <Card class="stat-card stat-profit"><span class="stat-icon red"><TrendingUp :size="22"/></span><div class="stat-label">Прибыль</div><strong>{{ money(report!.totals.profit) }}</strong><small class="stat-foot">Маржа {{ percentLabel(report!.totals.margin) }}</small><span class="soft-wave"></span></Card>
            <Card class="stat-card stat-expenses"><span class="stat-icon blue"><Tag :size="22"/></span><div class="stat-label">Расходы</div><strong>{{ money(report!.totals.expenses) }}</strong><small class="stat-foot">{{ percentLabel(totalExpenseShare) }} от выручки</small><span class="soft-wave"></span></Card>
            <Card class="stat-card stat-stock"><span class="stat-icon navy"><Package :size="22"/></span><div class="stat-label">В остатках</div><strong>{{ money(report!.stockValue) }}</strong><small class="stat-foot">{{ quantity(report!.stockQuantity) }}</small><span class="soft-wave"></span></Card>
          </section>

          <section class="chart-grid">
            <Card class="panel chart-panel"><div class="panel-title-row"><h2>Динамика прибыли</h2><span class="panel-note">по дням</span></div>
              <AnalyticsCharts kind="profit" :days="daily" :by-marketplace="marketplaces" :total-sales="marketplaceTotal" />
            </Card>
            <Card class="panel donut-panel"><div class="panel-title-row"><h2>Продажи по площадкам</h2><span class="panel-note">{{ quantity(marketplaceTotal) }}</span></div>
              <div class="donut-content"><AnalyticsCharts kind="marketplace" :days="daily" :by-marketplace="marketplaces" :total-sales="marketplaceTotal"/><div v-if="marketplaceTotal" class="donut-legend"><div v-for="market in marketplaces" :key="market.marketplace" class="legend-row"><MarketplaceBadge :marketplace="market.marketplace"/><span>{{ quantity(market.quantity) }}</span><strong>{{ percentLabel(market.quantity / marketplaceTotal * 100) }}</strong></div></div></div>
            </Card>
          </section>

          <section class="results-section"><div class="section-heading"><h2>Результаты</h2><Tabs v-model="resultTab" class="result-tabs"><TabsList class="segmented" aria-label="Группировка отчёта"><TabsTrigger value="product">По товарам</TabsTrigger><TabsTrigger value="marketplace">По площадкам</TabsTrigger></TabsList></Tabs></div>
            <Card class="panel result-panel"><div class="table-scroll"><Table class="data-table result-table"><thead><tr><th>{{ resultTab === 'product' ? 'Товар' : 'Площадка' }}</th><th>Продажи</th><th>Выручка</th><th>Себестоимость</th><th>Расходы</th><th>Прибыль</th><th>Маржа</th></tr></thead><tbody><tr v-for="row in resultsRows" :key="'productId' in row ? row.productId : row.marketplace"><td><div class="result-entity"><b>{{ displayLabel(row) }}</b><div class="mini-badges"><MarketplaceBadge v-for="market in productMarketplaces(row)" :key="market" :marketplace="market"/></div></div></td><td class="numeric">{{ quantity(row.quantity) }}</td><td class="numeric">{{ money(row.revenue) }}</td><td class="numeric">{{ money(row.cost) }}</td><td class="numeric">{{ money(row.expenses) }}</td><td class="numeric strong">{{ money(totalResult(row)) }}</td><td class="numeric">{{ percentLabel(row.margin) }}</td></tr><tr v-if="!resultsRows.length"><td colspan="7" class="empty-cell">За этот период продаж нет</td></tr></tbody><tfoot v-if="resultsRows.length"><tr><td>Итого</td><td class="numeric">{{ quantity(report!.totals.quantity) }}</td><td class="numeric">{{ money(report!.totals.revenue) }}</td><td class="numeric">{{ money(report!.totals.cost) }}</td><td class="numeric">{{ money(report!.totals.expenses) }}</td><td class="numeric strong">{{ money(report!.totals.profit) }}</td><td class="numeric">{{ percentLabel(report!.totals.margin) }}</td></tr></tfoot></Table></div><div class="expense-breakdown"><span>Расходы:</span><span>Комиссия <b>{{ money(report!.totals.commission) }}</b></span><span>Логистика <b>{{ money(report!.totals.logistics) }}</b></span><span>Реклама <b>{{ money(report!.totals.advertising) }}</b></span></div></Card>
          </section>
          <section class="bottom-section"><div class="section-heading"><h2>Продажи</h2><button class="text-link" @click="go('sales')">Все продажи <ArrowRight :size="16"/></button></div><div class="panel table-panel"><SalesTable :rows="currentSales" :products="products"/></div></section>
        </template>

        <template v-else-if="section === 'receipts'">
          <section class="summary-strip"><div><span>Поступило товаров</span><strong>{{ quantity(receiptQuantity) }}</strong></div><div><span>Закупочная стоимость</span><strong>{{ money(receiptValue) }}</strong></div><Button class="button-primary" @click="beginAdd('receipt')"><Plus :size="17"/> Добавить поступление</Button></section>
          <section class="panel page-table"><div class="table-scroll"><table class="data-table"><thead><tr><th>Дата</th><th>Товар</th><th>Количество</th><th>Цена за единицу</th><th class="numeric">Стоимость</th></tr></thead><tbody><tr v-for="row in report!.receipts" :key="row.id"><td>{{ shortDate(row.date) }}</td><td class="strong">{{ products.find(product => product.id === row.productId)?.name }}</td><td>{{ quantity(row.quantity) }}</td><td>{{ money(row.unitCost) }}</td><td class="numeric strong">{{ money(row.totalCost) }}</td></tr><tr v-if="!report!.receipts.length"><td colspan="5" class="empty-cell">За этот период поступлений нет</td></tr></tbody><tfoot v-if="report!.receipts.length"><tr><td>Итого</td><td></td><td>{{ quantity(receiptQuantity) }}</td><td></td><td class="numeric">{{ money(receiptValue) }}</td></tr></tfoot></table></div></section>
        </template>

        <template v-else-if="section === 'sales'">
          <section class="summary-strip"><div><span>Продано</span><strong>{{ quantity(report!.totals.quantity) }}</strong></div><div><span>Выручка</span><strong>{{ money(report!.totals.revenue) }}</strong></div><div><span>Прибыль</span><strong>{{ money(report!.totals.profit) }}</strong></div><Button class="button-primary" @click="beginAdd('sale')"><Plus :size="17"/> Добавить продажу</Button></section>
          <section class="panel page-table"><SalesTable :rows="currentSales" :products="products"/></section>
        </template>

        <template v-else>
          <section class="summary-strip inventory-summary"><div><span>Товарные остатки на {{ shortDate(period.to) }}</span><strong>{{ quantity(report!.stockQuantity) }}</strong></div><div><span>Стоимость по FIFO</span><strong>{{ money(report!.stockValue) }}</strong></div></section>
          <section class="panel page-table"><div class="table-scroll"><table class="data-table inventory-table"><thead><tr><th>Товар</th><th>Остаток</th><th class="numeric">Стоимость</th><th></th></tr></thead><tbody><template v-for="item in report!.inventory" :key="item.productId"><tr class="clickable-row" @click="toggleLots(item.productId)"><td class="strong">{{ products.find(product => product.id === item.productId)?.name }}</td><td>{{ quantity(item.quantity) }}</td><td class="numeric strong">{{ money(item.value) }}</td><td class="numeric"><button class="icon-button tiny" :aria-label="openLots.includes(item.productId) ? 'Свернуть партии' : 'Показать партии'" @click.stop="toggleLots(item.productId)"><ChevronDown v-if="openLots.includes(item.productId)" :size="17"/><ChevronRight v-else :size="17"/></button></td></tr><tr v-if="openLots.includes(item.productId)" class="detail-row"><td colspan="4"><div v-if="item.batches.length" class="batch-details"><div v-for="batch in item.batches" :key="batch.receiptId" class="lot-line"><span>Поступление {{ shortDate(batch.date) }}</span><span>{{ quantity(batch.quantity) }}</span><span>{{ money(batch.unitCost) }} / шт.</span><strong>{{ money(batch.value) }}</strong></div></div><div v-else class="batch-details muted">На эту дату остатка нет</div></td></tr></template><tr v-if="!report!.inventory.length"><td colspan="4" class="empty-cell">Нет товаров</td></tr></tbody><tfoot><tr><td>Итого</td><td>{{ quantity(report!.stockQuantity) }}</td><td class="numeric">{{ money(report!.stockValue) }}</td><td></td></tr></tfoot></table></div></section>
        </template>
      </template>
    </main>

    <nav class="mobile-nav" aria-label="Основная навигация">
      <button v-for="link in links" :key="link.id" :class="{ active: section === link.id }" @click="go(link.id)"><component :is="link.icon" :size="21" :stroke-width="1.8"/><span>{{ link.label }}</span></button>
    </nav>
    <Button v-if="!issue" class="floating-add" aria-label="Добавить операцию" @click="beginCurrentAdd()"><Plus :size="25"/></Button>
    <OperationDialog v-model:open="dialogOpen" v-model:kind="dialogKind" :products="products" :issue="modalIssue" :initial-date="period.to" @receipt="saveReceipt" @sale="saveSale"/>
    <Transition name="toast"><div v-if="notice" class="toast" role="status">{{ notice }}</div></Transition>
  </div>
</template>

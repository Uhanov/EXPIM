<script setup lang="ts">
import { ref } from 'vue'
import { ChevronDown, ChevronRight } from 'lucide-vue-next'
import type { CalculatedSale, Product } from '../domain/types.ts'
import { money, shortDate, quantity } from '../lib/format.ts'
import MarketplaceBadge from './MarketplaceBadge.vue'
import ProductImage from './ProductImage.vue'
import { Button } from './ui/button'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from './ui/table'

const props = defineProps<{ rows: CalculatedSale[]; products: Product[] }>()
const expanded = ref<string[]>([])
const toggle = (id: string) => expanded.value = expanded.value.includes(id) ? expanded.value.filter(value => value !== id) : [...expanded.value, id]
const productName = (id: string) => props.products.find(product => product.id === id)?.name ?? 'Товар'
</script>

<template>
  <Table class="data-table sales-table">
    <TableHeader><TableRow><TableHead>Дата</TableHead><TableHead>Площадка</TableHead><TableHead>Товар</TableHead><TableHead>Продано</TableHead><TableHead>Выручка</TableHead><TableHead>Себестоимость</TableHead><TableHead>Расходы</TableHead><TableHead>Прибыль</TableHead><TableHead aria-label="Детали"></TableHead></TableRow></TableHeader>
    <TableBody>
      <template v-for="row in rows" :key="row.id">
        <TableRow class="clickable-row" @click="toggle(row.id)">
          <TableCell>{{ shortDate(row.date) }}</TableCell>
          <TableCell><MarketplaceBadge :marketplace="row.marketplace" /></TableCell>
          <TableCell><div class="table-product"><ProductImage :src="products.find(product => product.id === row.productId)?.imageUrl" :alt="productName(row.productId)"/><span>{{ productName(row.productId) }}</span></div></TableCell>
          <TableCell>{{ quantity(row.quantity) }}</TableCell>
          <TableCell>{{ money(row.revenue) }}</TableCell>
          <TableCell>{{ money(row.cost) }}</TableCell>
          <TableCell>{{ money(row.expenses) }}</TableCell>
          <TableCell class="number-strong">{{ money(row.profit) }}</TableCell>
          <TableCell><Button variant="ghost" size="icon-sm" class="icon-button tiny" :aria-label="expanded.includes(row.id) ? 'Свернуть детали' : 'Показать детали'" @click.stop="toggle(row.id)"><ChevronDown v-if="expanded.includes(row.id)" :size="16"/><ChevronRight v-else :size="16"/></Button></TableCell>
        </TableRow>
        <TableRow v-if="expanded.includes(row.id)" class="detail-row">
          <TableCell colspan="9">
              <div class="sale-detail">
                <div><strong>FIFO-состав</strong><p v-if="row.allocations.length" class="allocation-equation">{{ row.allocations.map(item => `${item.quantity} × ${money(item.unitCost)}`).join(' + ') }} = {{ money(row.cost) }}</p><p v-else class="muted">Нет распределений</p></div>
                <div v-for="allocation in row.allocations" :key="allocation.receiptId" class="lot-line"><span>Поступление {{ shortDate(allocation.receiptDate) }}</span><span>{{ quantity(allocation.quantity) }} × {{ money(allocation.unitCost) }}</span><strong>{{ money(allocation.totalCost) }}</strong></div>
                <div class="lot-line expenses-line"><span>Комиссия {{ money(row.commission) }}</span><span>Логистика {{ money(row.logistics) }}</span><span>Реклама {{ money(row.advertising) }}</span></div>
              </div>
          </TableCell>
        </TableRow>
      </template>
      <TableRow v-if="rows.length === 0"><TableCell colspan="9" class="empty-cell">За этот период продаж нет</TableCell></TableRow>
    </TableBody>
  </Table>
</template>

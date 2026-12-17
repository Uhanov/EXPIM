<script setup lang="ts">
import { ref } from 'vue'
import { ChevronDown, ChevronRight } from 'lucide-vue-next'
import type { CalculatedSale, Product } from '../domain/types.ts'
import { money, shortDate, quantity } from '../lib/format.ts'
import MarketplaceBadge from './MarketplaceBadge.vue'

defineProps<{ rows: CalculatedSale[]; products: Product[] }>()
const expanded = ref<string[]>([])
const toggle = (id: string) => expanded.value = expanded.value.includes(id) ? expanded.value.filter(value => value !== id) : [...expanded.value, id]
</script>

<template>
  <div class="table-scroll">
    <table class="data-table sales-table">
      <thead><tr><th>Дата</th><th>Площадка</th><th>Товар</th><th>Продано</th><th>Выручка</th><th>Себестоимость</th><th>Расходы</th><th>Прибыль</th><th aria-label="Детали"></th></tr></thead>
      <tbody>
        <template v-for="row in rows" :key="row.id">
          <tr class="clickable-row" @click="toggle(row.id)">
            <td>{{ shortDate(row.date) }}</td>
            <td><MarketplaceBadge :marketplace="row.marketplace" /></td>
            <td>{{ products.find(p => p.id === row.productId)?.name }}</td>
            <td>{{ quantity(row.quantity) }}</td>
            <td>{{ money(row.revenue) }}</td>
            <td>{{ money(row.cost) }}</td>
            <td>{{ money(row.expenses) }}</td>
            <td class="number-strong">{{ money(row.profit) }}</td>
            <td><button class="icon-button tiny" type="button" :aria-label="expanded.includes(row.id) ? 'Свернуть детали' : 'Показать детали'" @click.stop="toggle(row.id)"><ChevronDown v-if="expanded.includes(row.id)" :size="16"/><ChevronRight v-else :size="16"/></button></td>
          </tr>
          <tr v-if="expanded.includes(row.id)" class="detail-row">
            <td colspan="9">
              <div class="sale-detail">
                <div><strong>FIFO-состав</strong><p v-if="row.allocations.length" class="allocation-equation">{{ row.allocations.map(item => `${item.quantity} × ${money(item.unitCost)}`).join(' + ') }} = {{ money(row.cost) }}</p><p v-else class="muted">Нет распределений</p></div>
                <div v-for="allocation in row.allocations" :key="allocation.receiptId" class="lot-line"><span>Поступление {{ shortDate(allocation.receiptDate) }}</span><span>{{ quantity(allocation.quantity) }} × {{ money(allocation.unitCost) }}</span><strong>{{ money(allocation.totalCost) }}</strong></div>
                <div class="lot-line expenses-line"><span>Комиссия {{ money(row.commission) }}</span><span>Логистика {{ money(row.logistics) }}</span><span>Реклама {{ money(row.advertising) }}</span></div>
              </div>
            </td>
          </tr>
        </template>
        <tr v-if="rows.length === 0"><td colspan="9" class="empty-cell">За этот период продаж нет</td></tr>
      </tbody>
    </table>
  </div>
</template>

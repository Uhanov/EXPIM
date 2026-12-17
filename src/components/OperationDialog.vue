<script setup lang="ts">
import { computed, reactive, watch } from 'vue'
import { Dialog, DialogContent, DialogDescription, DialogTitle } from './ui/dialog'
import { Button } from './ui/button'
import { Input } from './ui/input'
import { Label } from './ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select'
import DatePicker from './DatePicker.vue'
import { X } from 'lucide-vue-next'
import type { Product, Receipt, Sale } from '../domain/types.ts'
import { parseMoney, parseQuantity } from '../domain/validation.ts'
import { money } from '../lib/format.ts'

type Kind = 'choose' | 'receipt' | 'sale'
const props = defineProps<{ open: boolean; kind: Kind; products: Product[]; issue: string; initialDate: string }>()
const emit = defineEmits<{ 'update:open': [value: boolean]; 'update:kind': [value: Kind]; receipt: [value: Receipt]; sale: [value: Sale] }>()

const form = reactive<{ productId: string; date: string; quantity: string; unitPrice: string; commission: string; logistics: string; advertising: string; marketplace: Sale['marketplace'] }>({ productId: '', date: props.initialDate, quantity: '1', unitPrice: '', commission: '0', logistics: '0', advertising: '0', marketplace: 'ozon' })
const error = reactive({ message: '' })
const total = computed(() => {
  try {
    const result = parseQuantity(String(form.quantity)) * parseMoney(form.unitPrice)
    return Number.isSafeInteger(result) ? result : 0
  } catch { return 0 }
})

function clearForm() {
  error.message = ''
  form.productId = props.products[0]?.id ?? ''
  form.date = props.initialDate
  form.quantity = '1'
  form.unitPrice = ''
  form.commission = '0'
  form.logistics = '0'
  form.advertising = '0'
  form.marketplace = 'ozon'
}
watch(() => props.open, open => { if (open) clearForm() })
watch(() => props.kind, () => { if (props.open) clearForm() })
watch(() => props.products.map(product => product.id).join('|'), () => {
  if (!props.products.some(product => product.id === form.productId)) form.productId = props.products[0]?.id ?? ''
})

function submit() {
  error.message = ''
  try {
    const productId = form.productId || props.products[0]?.id
    const shared = { id: crypto.randomUUID(), productId: productId ?? '', date: form.date, quantity: parseQuantity(String(form.quantity)) }
    if (!productId) throw new Error('Выберите товар.')
    if (props.kind === 'receipt') {
      emit('receipt', { ...shared, unitCost: parseMoney(form.unitPrice) })
    } else {
      emit('sale', { ...shared, marketplace: form.marketplace, unitPrice: parseMoney(form.unitPrice), commission: parseMoney(form.commission), logistics: parseMoney(form.logistics), advertising: parseMoney(form.advertising) })
    }
  } catch (reason) {
    error.message = reason instanceof Error ? reason.message : 'Проверьте поля формы.'
  }
}
</script>

<template>
  <Dialog :open="open" @update:open="emit('update:open', $event)">
      <DialogContent class="dialog-content" :show-close-button="false" @open-auto-focus="(event: Event) => event.preventDefault()">
        <div class="dialog-heading"><div><DialogTitle class="dialog-title">{{ kind === 'receipt' ? 'Добавить поступление' : kind === 'sale' ? 'Добавить продажу' : 'Новая операция' }}</DialogTitle><DialogDescription class="dialog-description">Данные сразу попадут в расчёт FIFO и отчёт.</DialogDescription></div><Button variant="ghost" size="icon-sm" class="icon-button" type="button" aria-label="Закрыть" @click="emit('update:open', false)"><X :size="18"/></Button></div>
        <div v-if="kind === 'choose'" class="choice-list"><Button variant="outline" type="button" class="choice-button" @click="emit('update:kind', 'receipt')"><span class="choice-icon receipt-icon">↓</span><span><b>Поступление</b><small>Добавить закупочную партию</small></span></Button><Button variant="outline" type="button" class="choice-button" @click="emit('update:kind', 'sale')"><span class="choice-icon sale-icon">↗</span><span><b>Продажа</b><small>Добавить продажу на площадке</small></span></Button></div>
        <form v-else class="operation-form" @submit.prevent="submit">
          <Label class="field"><span>Товар</span><Select v-model="form.productId"><SelectTrigger><SelectValue placeholder="Выберите товар" /></SelectTrigger><SelectContent><SelectItem v-for="product in products" :key="product.id" :value="product.id">{{ product.name }}</SelectItem></SelectContent></Select></Label>
          <div class="field"><span>Дата</span><DatePicker v-model="form.date" accessible-label="Дата операции" /></div>
          <div class="form-grid"><Label class="field"><span>Количество, шт.</span><Input v-model="form.quantity" inputmode="numeric" type="text" pattern="[0-9]+" required /></Label><Label class="field"><span>{{ kind === 'receipt' ? 'Закупочная цена' : 'Цена за единицу' }}, ₽</span><Input v-model="form.unitPrice" inputmode="decimal" type="text" placeholder="0,00" required /></Label></div>
          <template v-if="kind === 'sale'">
            <Label class="field"><span>Площадка</span><Select v-model="form.marketplace"><SelectTrigger><SelectValue placeholder="Выберите площадку" /></SelectTrigger><SelectContent><SelectItem value="ozon">Ozon</SelectItem><SelectItem value="wb">Wildberries</SelectItem></SelectContent></Select></Label>
            <div class="form-grid three"><Label class="field"><span>Комиссия, ₽</span><Input v-model="form.commission" inputmode="decimal" type="text" /></Label><Label class="field"><span>Логистика, ₽</span><Input v-model="form.logistics" inputmode="decimal" type="text" /></Label><Label class="field"><span>Реклама, ₽</span><Input v-model="form.advertising" inputmode="decimal" type="text" /></Label></div>
          </template>
          <div class="form-total"><span>{{ kind === 'receipt' ? 'Стоимость поступления' : 'Выручка по продаже' }}</span><strong>{{ money(total) }}</strong></div>
          <p v-if="error.message || issue" class="form-error" role="alert">{{ error.message || issue }}</p>
          <div class="dialog-actions"><Button variant="outline" class="button-quiet" type="button" @click="emit('update:open', false)">Отмена</Button><Button class="button-primary" type="submit">Сохранить</Button></div>
        </form>
      </DialogContent>
  </Dialog>
</template>

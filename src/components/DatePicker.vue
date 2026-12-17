<script setup lang="ts">
import { computed, ref } from 'vue'
import type { HTMLAttributes } from 'vue'
import { parseDate, type DateValue } from '@internationalized/date'
import { CalendarDays, ChevronDown } from 'lucide-vue-next'
import { Button } from './ui/button'
import { Calendar } from './ui/calendar'
import { Popover, PopoverContent, PopoverTrigger } from './ui/popover'
import { shortDate } from '../lib/format.ts'

const props = withDefaults(defineProps<{
  modelValue: string
  accessibleLabel: string
  id?: string
  showIcon?: boolean
  class?: HTMLAttributes['class']
}>(), { showIcon: true })

const emit = defineEmits<{ 'update:modelValue': [value: string] }>()
const open = ref(false)
const selectedDate = computed(() => parseDate(props.modelValue))

function selectDate(value: DateValue | undefined) {
  if (!value) return
  emit('update:modelValue', value.toString())
  open.value = false
}
</script>

<template>
  <Popover v-model:open="open">
    <PopoverTrigger as-child>
      <Button
        :id="id"
        type="button"
        variant="outline"
        :aria-label="accessibleLabel"
        :aria-expanded="open"
        class="date-picker-trigger"
        :class="props.class"
      >
        <CalendarDays v-if="showIcon" :size="16" aria-hidden="true" />
        <span>{{ shortDate(modelValue) }}</span>
        <ChevronDown :size="14" class="date-picker-chevron" aria-hidden="true" />
      </Button>
    </PopoverTrigger>
    <PopoverContent class="date-picker-popover" align="start" :side-offset="6">
      <Calendar
        :model-value="selectedDate"
        :default-placeholder="selectedDate"
        locale="ru-RU"
        :week-starts-on="1"
        layout="month-and-year"
        initial-focus
        class="date-picker-calendar"
        @update:model-value="selectDate"
      />
    </PopoverContent>
  </Popover>
</template>

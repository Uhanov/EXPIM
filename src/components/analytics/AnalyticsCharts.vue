<script setup lang="ts">
import { computed, ref } from 'vue'
import { useElementSize } from '@vueuse/core'
import { VisAxis, VisCrosshair, VisDonut, VisGroupedBar, VisSingleContainer, VisXYContainer } from '@unovis/vue'
import type { Marketplace } from '../../domain/types.ts'
import { MARKETS } from '../../domain/types.ts'
import { shortDate } from '../../lib/format.ts'
import { ChartContainer, ChartTooltipContent, componentToString } from '../ui/chart'

const props = defineProps<{
  kind: 'profit' | 'marketplace'
  days: { date: string; profit: number }[]
  byMarketplace: { marketplace: Marketplace; quantity: number }[]
  totalSales: number
}>()

type ProfitDatum = { date: number; profit: number }
type DonutDatum = { id: Marketplace; label: string; value: number; color: string }
const profitData = computed<ProfitDatum[]>(() => props.days.map(row => ({ date: Date.parse(`${row.date}T00:00:00Z`), profit: row.profit / 100 })))
const profitPlot = ref<HTMLElement>()
const donutPlot = ref<HTMLElement>()
const { height: profitPlotHeight } = useElementSize(profitPlot)
const { width: donutPlotWidth, height: donutPlotHeight } = useElementSize(donutPlot)
const profitChartHeight = computed(() => Math.max(1, Math.floor(profitPlotHeight.value || 210)))
const denseProfitAxis = computed(() => profitData.value.length > 10)
const profitChartMargin = computed(() => ({ top: 20, right: 12, bottom: denseProfitAxis.value ? 58 : 28, left: 54 }))
const profitBarMaxWidth = computed(() => denseProfitAxis.value ? 32 : 78)
const donutChartSize = computed(() => Math.max(1, Math.floor(Math.min(donutPlotWidth.value || 210, donutPlotHeight.value || 210))))
const donutData = computed<DonutDatum[]>(() => props.byMarketplace.map(row => ({
  id: row.marketplace,
  label: MARKETS[row.marketplace].name,
  value: row.quantity,
  color: row.marketplace === 'ozon' ? '#1769f5' : '#a53df2',
})))
const minProfit = computed(() => Math.min(0, ...profitData.value.map(row => row.profit)))
const maxProfit = computed(() => Math.max(0, ...profitData.value.map(row => row.profit), 1))
const profitConfig = { profit: { label: 'Прибыль', color: '#c83d38' } }
const salesConfig = { sales: { label: 'Продажи', color: '#1769f5' } }
const profitTooltip = componentToString(profitConfig, ChartTooltipContent, {
  class: 'bg-white text-slate-900',
  labelFormatter(value: number | Date) {
    return shortDate(new Date(value).toISOString().slice(0, 10))
  },
})
</script>

<template>
  <ChartContainer v-if="kind === 'profit' && days.length" :config="profitConfig" class="profit-chart-container" aria-label="Прибыль по дням">
    <div ref="profitPlot" class="profit-chart-plot">
      <VisXYContainer :data="profitData" :height="profitChartHeight" :margin="profitChartMargin" :y-domain="[minProfit, maxProfit]">
        <VisGroupedBar :x="(d: ProfitDatum) => d.date" :y="(d: ProfitDatum) => d.profit" color="#c83d38" :rounded-corners="8" :group-padding="0.34" :bar-padding="0.18" :group-max-width="profitBarMaxWidth" />
        <VisAxis type="x" :x="(d: ProfitDatum) => d.date" :tick-values="profitData.map(day => day.date)" :tick-text-adaptive-sets="true" :tick-spacing="denseProfitAxis ? 36 : 175" :tick-text-angle="denseProfitAxis ? 90 : undefined" :tick-text-align="denseProfitAxis ? 'left' : 'center'" :grid-line="false" :tick-line="false" :domain-line="true" :tick-format="(value: number | Date) => new Date(value).toLocaleDateString('ru-RU', { day: '2-digit', month: '2-digit', timeZone: 'UTC' })" :tick-text-color="'#59617e'" :tick-text-font-size="'11px'" :tick-padding="8" />
        <VisAxis type="y" :tick-line="false" :domain-line="false" :grid-line="true" :num-ticks="4" :tick-format="(value: number | Date) => `${Math.round(Number(value))} ₽`" :tick-text-color="'#59617e'" :tick-text-font-size="'10px'" :tick-padding="7" />
        <VisCrosshair v-if="profitTooltip" :template="profitTooltip" :color="['#c83d38']" />
      </VisXYContainer>
    </div>
  </ChartContainer>
  <div v-else-if="kind === 'profit'" class="chart-empty"><span>За этот период продаж нет</span></div>

  <ChartContainer v-else-if="totalSales" :config="salesConfig" class="donut-chart-container" aria-label="Количество проданных единиц по площадкам">
    <div ref="donutPlot" class="donut-chart-plot">
      <VisSingleContainer :data="donutData" :width="donutChartSize" :height="donutChartSize" :margin="{ top: 4, right: 4, bottom: 4, left: 4 }">
        <VisDonut :value="(d: DonutDatum) => d.value" :color="(d: DonutDatum) => d.color" :arc-width="24" :corner-radius="2" :show-background="false" :central-label="String(totalSales)" central-sub-label="продано, шт." />
      </VisSingleContainer>
    </div>
  </ChartContainer>
  <div v-else class="chart-empty"><span>За этот период продаж нет</span></div>
</template>

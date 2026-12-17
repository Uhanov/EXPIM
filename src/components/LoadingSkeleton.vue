<script setup lang="ts">
import { Skeleton } from './ui/skeleton'

const barHeights = ['42%', '72%', '56%', '64%', '48%', '80%', '59%']
const tableWidths = ['78%', '61%', '70%', '54%']
</script>

<template>
  <div class="loading-skeleton" role="status" aria-label="Загрузка данных">
    <span class="sr-only">Загрузка данных</span>

    <div class="loading-heading">
      <div class="loading-heading-copy"><Skeleton class="loading-title"/><Skeleton class="loading-subtitle"/></div>
      <div class="loading-heading-actions"><Skeleton class="loading-period"/><Skeleton class="loading-action"/></div>
    </div>

    <div class="stats-grid loading-stats" aria-hidden="true">
      <div v-for="item in 4" :key="item" class="panel loading-stat">
        <Skeleton class="loading-stat-icon"/>
        <div class="loading-stat-copy"><Skeleton class="loading-stat-label"/><Skeleton class="loading-stat-value"/><Skeleton class="loading-stat-foot"/></div>
      </div>
    </div>

    <div class="chart-grid loading-chart-grid" aria-hidden="true">
      <div class="panel chart-panel loading-chart-panel">
        <Skeleton class="loading-panel-title"/>
        <div class="loading-bars"><Skeleton v-for="(height, index) in barHeights" :key="index" class="loading-bar" :style="{ height }"/></div>
      </div>
      <div class="panel donut-panel loading-chart-panel">
        <Skeleton class="loading-panel-title"/>
        <div class="loading-donut-content"><Skeleton class="loading-donut"/><div class="loading-legend"><Skeleton/><Skeleton/><Skeleton/><Skeleton/></div></div>
      </div>
    </div>

    <div class="loading-results-heading" aria-hidden="true"><Skeleton class="loading-results-title"/><Skeleton class="loading-tabs"/></div>
    <div class="panel loading-table" aria-hidden="true">
      <div class="loading-table-header"><Skeleton v-for="item in 5" :key="item"/></div>
      <div v-for="(width, index) in tableWidths" :key="index" class="loading-table-row"><Skeleton class="loading-table-product" :style="{ width }"/><Skeleton class="loading-table-number"/><Skeleton class="loading-table-number"/><Skeleton class="loading-table-number"/><Skeleton class="loading-table-number"/></div>
    </div>
  </div>
</template>

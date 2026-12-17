<script setup lang="ts">
import { MARKETS, type Marketplace } from '../domain/types.ts'
import { Badge } from './ui/badge'

defineProps<{ marketplace: Marketplace }>()
</script>

<template>
  <Badge class="market-badge" :class="`market-${marketplace}`">{{ MARKETS[marketplace].name }}</Badge>
</template>

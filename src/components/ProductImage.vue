<script setup lang="ts">
import { ref, watch } from 'vue'
import { Package } from 'lucide-vue-next'

const props = withDefaults(defineProps<{
  src?: string
  alt: string
  size?: 'small' | 'medium'
}>(), { size: 'small' })

const failed = ref(false)
watch(() => props.src, () => { failed.value = false })
</script>

<template>
  <span class="product-image" :class="`product-image-${size}`">
    <img v-if="src && !failed" :src="src" :alt="alt" loading="lazy" @error="failed = true" />
    <span v-else class="product-image-placeholder" aria-hidden="true"><Package :size="size === 'small' ? 18 : 22" /></span>
  </span>
</template>

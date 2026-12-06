<template>
  <span class="tabular-nums">
    <span aria-hidden="true">{{ number.format(display) }}</span>
    <span class="sr-only">{{ number.format(value) }}</span>
  </span>
</template>

<script setup>
import { computed, onBeforeUnmount, onMounted, ref } from 'vue';
import { formatLocale } from '../i18n/index.js';

const props = defineProps({ value: { type: Number, required: true } });
const number = computed(() => new Intl.NumberFormat(formatLocale.value));
const display = ref(props.value);
let frame;
onMounted(() => {
  if (!props.value || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const start = performance.now();
  function count(now) {
    const progress = Math.min(1, (now - start) / 650);
    display.value = Math.round(props.value * (1 - (1 - progress) ** 3));
    if (progress < 1) frame = requestAnimationFrame(count);
  }
  display.value = 0;
  frame = requestAnimationFrame(count);
});
onBeforeUnmount(() => cancelAnimationFrame(frame));
</script>

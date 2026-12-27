<template>
  <span ref="sparkles" class="hint pointer-events-none absolute inset-0" aria-hidden="true"
    :style="{ fontSize: (15 + count * 3) + 'px' }">
    <svg v-for="i in count + 1" :key="i" viewBox="0 0 32 32" fill="currentColor">
      <path :d="star" />
    </svg>
  </span>
</template>

<script setup>
import { onMounted, ref } from 'vue'
import { star } from './recapShapes.js'

const props = defineProps({ count: { type: Number, required: true } })
const sparkles = ref(null)

onMounted(() => {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
  const scale = 1 + props.count * .014
  sparkles.value.parentElement.animate?.([
    { scale: 1 }, { scale: .96 }, { scale }, { scale: 1 },
  ], { duration: 280, easing: 'ease-out' })
})
</script>

<style scoped>
.hint { display: none; }
@media (prefers-reduced-motion: no-preference) {
  .hint { display: block; }
  .hint svg {
    position: absolute;
    top: 0;
    right: 3%;
    width: 1em;
    color: var(--color-warning);
    filter: drop-shadow(0 0 4px currentColor);
    animation: twinkle .43s both;
  }
  .hint svg:nth-child(2) { right: 82%; top: 55%; width: .72em; color: var(--color-accent); }
  .hint svg:nth-child(3) { right: 25%; top: 58%; width: .55em; color: var(--color-secondary); }
  .hint svg:nth-child(4) { right: 64%; width: .8em; }
  .hint svg:nth-child(5) { right: 45%; top: 44%; width: .65em; color: var(--color-accent); }
  .hint svg:nth-child(6) { right: 94%; width: .58em; }
  .hint svg:nth-child(even) { animation-delay: 45ms; }
}
@keyframes twinkle {
  from { opacity: 0; transform: scale(.2) rotate(-35deg); }
  32% { opacity: 1; transform: translateY(-35%) scale(1.12); }
  to { opacity: 0; transform: translateY(-108%) scale(.55) rotate(35deg); }
}
</style>

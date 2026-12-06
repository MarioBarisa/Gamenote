<template>
  <div class="recap-cover bg-base-300 rounded-box overflow-hidden">
    <img v-if="src && !failed" :src="src" alt="" class="h-full w-full object-cover" referrerpolicy="no-referrer" @error="failed = true" />
    <div v-else class="grid h-full place-items-center text-base-content/35">
      <GamenoteLogo class="size-12" />
    </div>
  </div>
</template>

<script setup>
import { computed, ref, watch } from 'vue';
import GamenoteLogo from './GamenoteLogo.vue';
import { visibleRecapCover } from '../services/recap.js';

const props = defineProps({ image: String });
const failed = ref(false);
const src = computed(() => visibleRecapCover(props.image));
watch(src, () => { failed.value = false; });
</script>

<style scoped>
.recap-cover { animation: reveal .4s ease-out both; }
@keyframes reveal {
  from { opacity: 0; transform: translateY(10px) scale(.97); }
}
@media (prefers-reduced-motion: reduce) {
  .recap-cover { animation: none; }
}
</style>

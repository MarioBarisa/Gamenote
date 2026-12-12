<template>
  <img v-if="src && !failed" :src="src" class="ambient" alt="" referrerpolicy="no-referrer" />
  <div v-bind="$attrs" class="recap-cover bg-base-300 rounded-box overflow-hidden">
    <img v-if="src && !failed" :src="src" alt="" class="h-full w-full object-cover" referrerpolicy="no-referrer" @error="failed = true" />
    <div v-else class="cover-placeholder grid h-full place-items-center">
      <GamenoteLogo class="size-12" />
    </div>
  </div>
</template>

<script setup>
import { computed, ref, watch } from 'vue';
import GamenoteLogo from './GamenoteLogo.vue';
import { visibleRecapCover } from '../services/recap.js';

defineOptions({ inheritAttrs: false });
const props = defineProps({ image: String });
const failed = ref(false);
const src = computed(() => visibleRecapCover(props.image));
watch(src, () => { failed.value = false; });
</script>

<style scoped>
.ambient {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
  pointer-events: none;
  z-index: -1;
  filter: blur(24px) saturate(1.9);
  opacity: .21;
  mask-image: linear-gradient(130deg, black, #0005);
}
.cover-placeholder {
  color: var(--accent);
  background:
    radial-gradient(currentColor .8px, transparent 1px) center / 12px 12px,
    linear-gradient(135deg, var(--recap-ink-1), var(--recap-ink-3));
  background-blend-mode: soft-light;
}
.cover-placeholder svg {
  color: var(--color-base-100);
  rotate: -8deg;
}
@media (prefers-reduced-motion: no-preference) {
  .recap-cover img { animation: reveal 1.38s cubic-bezier(.16,.7,.25,1); }
}
@keyframes reveal {
  from { transform: scale(1.13); }
}
</style>

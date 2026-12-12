<template>
  <component :is="enabled ? 'hover-tilt' : 'div'" class="recap-tilt" v-bind="enabled ? attrs : {}">
    <slot />
    <div v-if="enabled" class="recap-foil" aria-hidden="true"></div>
  </component>
</template>

<script setup>
import { onBeforeUnmount, onMounted, ref } from 'vue';
import { ensureHoverTilt, tiltAttributes } from '../services/hoverTilt.js';

const attrs = tiltAttributes('prism');
const enabled = ref(false);
let query;

function updateTilt() {
  enabled.value = query.matches;
  if (enabled.value) ensureHoverTilt();
}

onMounted(() => {
  query = window.matchMedia('(min-width: 1024px) and (hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)');
  query.addEventListener('change', updateTilt);
  updateTilt();
});
onBeforeUnmount(() => query.removeEventListener('change', updateTilt));
</script>

<style>
.recap-tilt {
  display: block;
  width: 100%;
  aspect-ratio: 1;
}
.recap-tilt::part(container),
.recap-tilt::part(tilt) {
  border-radius: 4.6%;
  isolation: isolate;
  height: 100%;
}
.recap-foil {
  pointer-events: none;
  position: absolute;
  inset: 0;
  border-radius: 4.6%;
  background:
    url('../assets/tcg/foil-spectrum.svg') calc(var(--hover-tilt-x, .5) * 100%) calc(var(--hover-tilt-y, .5) * 100%) / 135% 135%,
    var(--hover-tilt-default-gradient);
  background-blend-mode: color-burn;
  mix-blend-mode: soft-light;
  opacity: calc(var(--hover-tilt-opacity, 0) * .6);
}
</style>

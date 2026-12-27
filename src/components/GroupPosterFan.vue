<template>
  <div class="relative isolate shrink-0 lg:order-last lg:w-1/2">
    <TransitionGroup tag="div" name="glow"
      move-class="glow-move" enter-from-class="glow-enter-from" leave-to-class="glow-leave-to" aria-hidden="true"
      class="absolute inset-0 -z-10 opacity-35 blur-2xl" :class="{ animated: theme.animationsEnabled }">
      <div v-for="(poster, index) in visible" :key="poster.id" class="absolute inset-y-0 left-0 bg-cover bg-center"
        :style="{ backgroundImage: 'url(' + JSON.stringify(poster.src) + ')', width: 100 / visible.length + '%', transform: 'translateX(' + index * 100 + '%)' }"></div>
    </TransitionGroup>
    <TransitionGroup tag="div" name="fan"
      move-class="fan-move" enter-from-class="fan-enter-from" leave-to-class="fan-leave-to" class="poster-shelf relative mx-auto touch-pan-y touch-pinch-zoom"
      :class="{ animated: theme.animationsEnabled, single: visible.length === 1, wide: visible.length > 5 }"
      @before-leave="element => element.inert = true"
      @touchstart.passive="startSwipe" @touchend.passive="endSwipe">
      <RouterLink v-for="(poster, index) in visible" :key="poster.id" :to="`/game/${poster.id}`"
        :style="position(index)" draggable="false"
        class="absolute rounded-lg sm:rounded-xl focus-visible:outline-2 focus-visible:outline-offset-2">
        <img :src="poster.src" :alt="poster.title" loading="lazy" draggable="false" @error="usePlaceholder"
          class="pointer-events-none size-full rounded-[inherit] object-cover shadow-xl ring-1 ring-base-content/15" />
      </RouterLink>
    </TransitionGroup>
    <div v-if="posters.length > size" class="flex items-center justify-center gap-2 pt-2 pb-2">
      <button type="button" class="btn btn-circle btn-ghost bg-base-200/80" :aria-label="$t('ux.previousCovers')" @click="move(-1)">
        <svg class="size-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="m15 6-6 6 6 6"/></svg>
      </button>
      <span class="badge badge-sm bg-base-200 tabular-nums" aria-live="polite">{{ center + 1 }} / {{ posters.length }}</span>
      <button type="button" class="btn btn-circle btn-ghost bg-base-200/80" :aria-label="$t('ux.nextCovers')" @click="move(1)">
        <svg class="size-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="m9 6 6 6-6 6"/></svg>
      </button>
    </div>
  </div>
</template>

<script setup>
import { useThemeStore } from '../stores/theme.js';
import { computed, onUnmounted, ref, watch } from 'vue';

const theme = useThemeStore();
const props = defineProps({ posters: { type: Array, required: true } });
const desktop = window.matchMedia('(min-width: 80rem)');
const size = ref(desktop.matches ? 7 : 5);
function resize() {
  size.value = desktop.matches ? 7 : 5;
}
desktop.addEventListener('change', resize);
onUnmounted(() => desktop.removeEventListener('change', resize));

const start = ref(0);
const count = computed(() => props.posters.length);
const center = computed(() => (start.value + Math.floor(size.value / 2)) % count.value);
const visible = computed(() => {
  if (count.value <= size.value) return props.posters;
  return Array.from({ length: size.value }, (_, i) => props.posters[(start.value + i) % count.value]);
});
watch([count, size], () => {
  if (count.value <= size.value || start.value >= count.value) start.value = 0;
});

function position(index) {
  const offset = index - (visible.value.length - 1) / 2;
  const distance = Math.abs(offset);
  const wide = visible.value.length > 5;
  const spacing = wide ? 11 : visible.value.length === 5 ? 14 : 18;
  return {
    '--x': offset * spacing + 'cqw',
    '--y': offset * offset * (wide ? .85 : 2.53) + 'cqw',
    '--edge': Math.sign(offset) * 24 + '%',
    '--layer': size.value - distance * 2,
    '--angle': offset * (wide ? 7 : 10.5) + 'deg',
    '--scale': 1 - distance * (wide ? .04 : .065),
  };
}

function move(direction) {
  if (count.value > size.value) start.value = (start.value + direction + count.value) % count.value;
}

let touch;
function startSwipe(event) {
  touch = event.touches.length === 1 ? event.touches[0] : null;
}
function endSwipe(event) {
  if (!touch || event.touches.length) return;
  const end = event.changedTouches[0];
  const dx = end.clientX - touch.clientX;
  if (Math.abs(dx) > Math.max(40, Math.abs(end.clientY - touch.clientY))) move(dx < 0 ? 1 : -1);
  touch = null;
}
function usePlaceholder(event) {
  const image = event.currentTarget;
  if (image.getAttribute('src') !== '/game-placeholder.svg') image.src = '/game-placeholder.svg';
}
</script>

<style scoped>
.poster-shelf { container-type: inline-size; width: min(100%, 34rem); aspect-ratio: 1.58; }
.poster-shelf a {
  top: 47%;
  left: 50%;
  --x: 0cqw;
  --y: 0cqw;
  --scale: 1;
  --edge: 0%;
  --position: translate3d(calc(-50% + var(--x)), calc(-50% + var(--y)), 0);
  z-index: var(--layer);
  width: 31%;
  aspect-ratio: 2 / 3;
  transform: var(--position) rotate(var(--angle)) scale(var(--scale));
}
.wide { width: min(100%, 44rem); aspect-ratio: 2.12; }
.wide a { width: 23%; }
.single a { width: 34%; }
.poster-shelf a:focus-visible { z-index: 8; }
.poster-shelf a:focus-visible img { transform: translateY(-4%) scale(1.035); }
@media (hover: hover) and (pointer: fine) {
  .poster-shelf a:hover img {
    transform: translateY(-6%) scale(1.04);
    box-shadow: 0 10px 24px #0004, 0 0 0 2px var(--color-base-content);
  }
}
@media (prefers-reduced-motion: no-preference) {
  .poster-shelf.animated img {
    transition: transform .38s cubic-bezier(.2,.72,.24,1), box-shadow .3s ease;
  }
  .poster-shelf.animated a:not(.fan-move),
  .animated > div:not(.glow-move) {
    transition: transform .42s cubic-bezier(.22,.72,.24,1), opacity .24s ease, z-index .3s ease;
  }
  .animated .fan-enter-from, .animated .fan-leave-to {
    opacity: 0;
    transform: var(--position) translate(var(--edge), 6%) rotate(var(--angle)) scale(.76);
  }
  .animated .glow-enter-from, .animated .glow-leave-to { opacity: 0; }
}
</style>

<template>
  <a v-bind="$attrs" :href="router.resolve('/').href" :aria-label="$t('common.gamenoteHome')"
    class="relative cursor-pointer touch-manipulation select-none" @click="tap">
    <slot />
    <LogoSparkles v-if="taps || (playing && showSkater)" :key="taps" :count="taps || 5" />
    <span v-if="playing" ref="tag" :class="{ painting: showSkater }" aria-hidden="true"
      class="tag pointer-events-none absolute inset-y-0 left-0 flex w-3/4 max-w-56 items-center justify-center sm:w-full">
      <svg class="absolute h-full w-full text-secondary" viewBox="0 0 210 42" preserveAspectRatio="none" fill="none" stroke="currentColor" stroke-linecap="round">
        <path stroke-width="12" d="M201 14 29 9l151 15L9 16l180 10L20 30" />
        <path stroke-width="3" d="M19 11 185 4M45 25v15m7-16v10m116-6v10M5 26l198-8" />
        <path stroke-width="2" class="text-accent" d="M18 37q50-10 159-4l-38 4"/>
      </svg>
      <span class="relative -rotate-3 text-base font-black italic tracking-tight text-secondary-content sm:text-xl">{{ $t('layout.leaSticker') }}</span>
    </span>
  </a>
  <Teleport v-if="playing && showSkater && tag" to="footer.footer">
    <LeaRide :tag="tag" @finish="stop" />
  </Teleport>
</template>

<script setup>
import { defineAsyncComponent, ref, watch, onUnmounted } from 'vue';
import { useThemeStore } from '../stores/theme.js';
import LogoSparkles from './LogoSparkles.vue';
import { useRouter } from 'vue-router';

defineOptions({ inheritAttrs: false });
const router = useRouter();
const theme = useThemeStore();
const playing = ref(false);
const showSkater = ref(false);
const LeaRide = defineAsyncComponent(() => import('./LeaRide.vue'));
const tag = ref(null);
const taps = ref(0);
let timer;
let endTimer;

function reset() {
  clearTimeout(timer);
  taps.value = 0;
}

function stop() {
  reset();
  clearTimeout(endTimer);
  playing.value = false;
}

watch([router.currentRoute, () => theme.animationsEnabled], stop);

function tap(event) {
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return;
  event.preventDefault();
  if (playing.value && event.detail !== 0) return;
  if (!theme.animationsEnabled || event.detail === 0) {
    stop();
    router.push('/');
    return;
  }
  clearTimeout(timer);
  taps.value++;
  const allowMotion = window.matchMedia('(prefers-reduced-motion: no-preference)').matches;
  if (taps.value < 5) {
    timer = setTimeout(() => {
      reset();
      router.push('/');
    }, 450);
    return;
  }
  reset();
  showSkater.value = allowMotion;
  playing.value = true;
  if (!showSkater.value) endTimer = setTimeout(stop, 3000);
}

onUnmounted(stop);
</script>

<style scoped>
.painting { clip-path: inset(0 100% 0 0); }
</style>

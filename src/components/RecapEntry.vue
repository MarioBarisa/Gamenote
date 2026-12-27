<template>
  <div v-if="recap.available && !dismissed" class="recap-entry flex items-center rounded-2xl bg-base-200"
    :class="{ 'mb-3': banner }">
    <button ref="trigger" class="flex cursor-pointer min-w-0 flex-1 items-center justify-between gap-2 rounded-2xl px-4 py-2 transition-opacity hover:opacity-85 active:opacity-65"
      type="button" :aria-label="$t('recap.open')" :aria-describedby="id" @click="open = true">
      <span class="flex w-full min-w-0 flex-col items-start">
        <svg ref="edition" class="edition h-14 w-full max-w-[286px]" viewBox="0 0 256 50" preserveAspectRatio="xMinYMid meet" aria-hidden="true">
          <defs>
            <mask :id="id + '-mark'" style="mask-type: alpha" maskUnits="userSpaceOnUse" x="0" y="0" width="256" height="50" fill="white" color="white" font-family="system-ui">
              <GamenoteLogo x="1" y="5" width="48" height="40" />
              <text x="59" y="37" font-size="33" letter-spacing="-1.6" font-weight="900">{{ recap.year }}</text>
              <text x="150" y="37" font-size="32" letter-spacing="-1.25" font-weight="900">{{ $t('recap.banner') }}</text>
            </mask>
            <linearGradient :id="id + '-sky'" x2="95%" y2="60%">
              <stop :stop-color="ink[2]" />
              <stop offset=".28" :stop-color="foil[2]" />
              <stop offset=".58" :stop-color="ink[3]" />
              <stop offset=".85" :stop-color="foil[1]" />
              <stop offset="1" :stop-color="ink[0]" />
            </linearGradient>
            <linearGradient v-for="(colors, index) in waves" :key="index" :id="id + '-wave-' + index" gradientUnits="userSpaceOnUse" x1="0" :y1="index ? 7 : 6" x2="0" y2="44">
              <stop :stop-color="colors[0]" />
              <stop :offset="index ? .58 : .38" :stop-color="colors[1]" />
              <stop offset="1" :stop-color="colors[2]" />
            </linearGradient>
          </defs>
          <g :mask="`url(#${id}-mark)`">
            <rect width="256" height="50" :fill="`url(#${id}-sky)`" />
            <path v-for="(path, index) in ribbons" :key="index" :d="path" :fill="`url(#${id}-wave-${index})`"
               :stroke="index ? ink[1] : 'light-dark(' + foil[0] + ', #eaffff)'" :stroke-width="index ? .65 : .85" />
          </g>
        </svg>
        <span :id="id" :class="recap.preview ? 'text-xs text-left' : 'sr-only'">{{ $t(recap.preview ? 'recap.preview' : 'recap.ready', { year: recap.year }) }}</span>
      </span>
      <svg class="size-7 shrink-0" viewBox="0 0 28 28" aria-hidden="true">
        <circle cx="14" cy="14" r="14" :fill="ink[0]" />
        <path d="M8 14h12m-5-5 5 5-5 5" stroke="var(--color-base-200)" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" fill="none" />
      </svg>
    </button>
    <button v-if="banner" class="btn btn-ghost btn-circle btn-sm mr-2" type="button" :aria-label="$t('recap.dismiss')" @click="dismiss">
      <XIcon />
    </button>
    <RecapModal v-if="open" @close="close" />
  </div>
</template>

<script setup>
import { computed, defineAsyncComponent, nextTick, ref, useId, watch } from 'vue';
import GamenoteLogo from './GamenoteLogo.vue';
import XIcon from './RecapCloseIcon.vue';
import { useUserStore } from '../stores/user.js';
import { useRecapStore } from '../stores/recap.js';
import { recapDismissalKey, recapHue, recapYearColors } from '../services/recap.js';

const RecapModal = defineAsyncComponent(() => import('./RecapModal.vue'));
const props = defineProps({ banner: Boolean });
const user = useUserStore();
const recap = useRecapStore();
const id = useId();
const foreground = 'light-dark(oklch(21% .006 285.885), oklch(97.807% .029 256.847))';
const ink = computed(() => recapYearColors(recap.year, foreground));
const foil = computed(() => {
  const hue = recapHue(recap.year);
  function mix(offset, light, dark, lightWeight, darkWeight) {
    const color = hue + offset;
    return 'light-dark(' +
      `color-mix(in oklab, ${foreground} ${lightWeight}%, hsl(${color} 100% ${light}%)), ` +
      `color-mix(in oklab, ${foreground} ${darkWeight}%, hsl(${color} 100% ${dark}%)))`;
  }
  return [mix(-27, 32, 59, 24, 5), mix(5, 40, 60, 23, 6), mix(49, 50, 70, 22, 8)];
});
const waves = computed(() => [[ink.value[1], foil.value[0], foil.value[1]], [foil.value[1], ink.value[0], foil.value[2]]]);
const edition = ref(null);
const ribbons = [ribbon(0, false), ribbon(0, true)];

// Iste krivulje kao u mobilnom Recapu.
function ribbon(phase, front) {
  const turn = phase * Math.PI * 2;
  const level = front ? 29 : 21;
  const offset = front ? 1.15 : 0;
  let path = 'M-30 56 V';
  let previous = 0;
  for (let x = -30; x <= 285; x += 15) {
    const swell = 9 * Math.sin(x / 39 - turn + offset);
    const ripple = 4 * Math.cos(x / 17 - turn * (front ? 3 : 2) - offset);
    const y = Math.round((level + swell + ripple) * 100) / 100;
    path += x === -30 ? String(y) : ` Q${x - 7.5} ${previous} ${x} ${(previous + y) / 2}`;
    previous = y;
  }
  return path + ' V56Z';
}

const trigger = ref(null);
const open = ref(false);
watch([edition, open], ([svg, covered], _, onCleanup) => {
  if (!svg || covered) return;
  const paths = svg.querySelectorAll('g > path');
  const motion = matchMedia('(prefers-reduced-motion: no-preference)');
  let visible = true;
  let frame;
  let start;
  function paint(now) {
    start ??= now;
    const phase = ((now - start) % 4200) / 4200;
    paths.forEach((path, i) => path.setAttribute('d', ribbon(phase, i === 1)));
    frame = requestAnimationFrame(paint);
  }
  function update() {
    cancelAnimationFrame(frame);
    start = undefined;
    if (visible && motion.matches) frame = requestAnimationFrame(paint);
    else paths.forEach((path, i) => path.setAttribute('d', ribbons[i]));
  }
  const observer = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    update();
  });
  observer.observe(svg);
  motion.addEventListener('change', update);
  onCleanup(() => {
    observer.disconnect();
    cancelAnimationFrame(frame);
    motion.removeEventListener('change', update);
  });
}, { flush: 'post' });

const dismissed = ref(false);
const key = computed(() => {
  const dismissal = recapDismissalKey(user.user?.id, recap.year);
  return recap.preview ? `${dismissal}.preview` : dismissal;
});

watch(key, () => {
  open.value = false;
  dismissed.value = false;
  if (props.banner) {
    try {
      dismissed.value = [key.value, key.value.replace('gamenote.recap.', 'gamenote.rewind.')]
        .some(value => localStorage.getItem(value) === '1');
    } catch { /* Pohrana može biti nedostupna. */ }
  }
  recap.loadAvailability();
}, { immediate: true });

watch(() => recap.availabilityState, state => {
  if (state === 'idle') recap.loadAvailability();
});

function dismiss() {
  dismissed.value = true;
  try { localStorage.setItem(key.value, '1'); } catch { /* Zatvaranje vrijedi u ovoj sesiji. */ }
}

async function close() {
  open.value = false;
  await nextTick();
  trigger.value?.focus({ preventScroll: true });
}
</script>

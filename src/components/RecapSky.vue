<template>
  <div class="sky pointer-events-none absolute inset-0 -z-10 overflow-hidden" aria-hidden="true">
    <svg v-for="(path, index) in marks" :key="index" class="mark absolute" viewBox="0 0 32 32"
      :style="{ left: positions[index][0] + '%', top: positions[index][1] + '%', animationDelay: -index * 1.75 + 's' }">
      <path :d="path" fill="currentColor" />
    </svg>
    <svg class="floor absolute inset-x-0 bottom-0 h-[19%] max-h-[150px] w-full" viewBox="0 0 800 160"
      preserveAspectRatio="none" fill="none" stroke="currentColor" stroke-width="1.5">
      <path v-for="i in 23" :key="i" :d="`M${400 + (i - 12) * 38} 0 l${(i - 12) * 100} 160`" />
      <path v-for="row in 7" :key="'row-' + row" class="row" d="M0 0H800"
        :style="{ '--depth': depth(row) + 'px', animationDelay: -row * 1.8 + 's' }" />
    </svg>
  </div>
</template>

<script setup>
import { computed } from 'vue';
import { star, pad, heart } from './recapShapes.js';

const props = defineProps({ intro: Boolean });
const marks = [pad, star, heart, star, heart, pad, star, star];
const positions = computed(() => props.intro
  ? [[13, 22], [79, 15], [90, 26], [7, 59], [10, 80], [91, 77], [31, 11], [69, 84]]
  : [[4, 25], [76, 4], [91, 13], [3, 59], [9, 80], [95, 77], [52, 8], [96, 42]]);

function depth(row) {
  const horizon = 160 * .38;
  return (160 + horizon) / (1 + row * 160 / (7 * horizon)) - horizon;
}
</script>

<style scoped>
.sky::before {
  content: '';
  position: absolute;
  inset: 0;
  max-width: 620px;
  height: 245px;
  color: var(--chapter);
  opacity: .21;
  background: radial-gradient(ellipse 62% 100% at 4% 0, currentColor, transparent);
  transition: color .42s ease;
}
.mark {
  width: 13px;
  opacity: .44;
  translate: -50% -50%;
  color: var(--recap-ink-1);
  rotate: -14deg;
}
[data-sky="hero"] .mark { width: 17px; opacity: .75; }
.mark:nth-child(even) { color: var(--recap-ink-3); rotate: 12deg; }
.mark:nth-child(3), .mark:nth-child(5) { color: #fa567e; }
.floor {
  color: light-dark(#0002, #fff3);
  mask-image: linear-gradient(transparent, #0006 24%, black 80%, #0009);
}
.row { transform: translateY(var(--depth)); }
@media (prefers-reduced-motion: no-preference) {
  .mark { animation: drift 9.2s ease-in-out infinite; }
  .row { animation: travel 12.6s cubic-bezier(.52, .14, .86, .49) infinite; }
}
@keyframes drift {
  0%, 100% { transform: translate(4px, -6px) rotate(-6deg); }
  50% { transform: translate(-4px, 6px) rotate(6deg); }
}
@keyframes travel {
  from { transform: translateY(0); }
  to { transform: translateY(160px); }
}
</style>

<template>
  <div class="recap-hero flex flex-col items-center justify-center text-center gap-5 p-6 sm:p-10">
    <div class="arcade" aria-hidden="true">
      <svg class="floor" viewBox="0 0 800 160" preserveAspectRatio="none" fill="none" stroke="currentColor">
        <path v-for="i in 23" :key="i" :d="`M${400 + (i - 12) * 38} 0 l${(i - 12) * 100} 160`" />
        <path d="M0 1H800 M0 9H800 M0 21H800 M0 40H800 M0 68H800 M0 107H800 M0 159H800" />
      </svg>
      <svg v-for="(mark, i) in marks" :key="i" class="mark" viewBox="0 0 32 32"
        :style="{ left: mark.x, top: mark.y, '--delay': i * 75 + 'ms' }">
        <path :d="mark.path" fill="currentColor" fill-rule="evenodd" />
      </svg>
    </div>
    <img :src="logo" alt="" class="intro-logo w-16 sm:w-20 object-contain" />
    <h2 class="flex flex-col items-center">
      <span class="font-black text-2xl sm:text-4xl tracking-tight">{{ $t('recap.title') }}</span>
      <span class="sr-only">{{ year }}</span>
      <span class="year-stage" aria-hidden="true">
        <span class="recap-year">{{ year }}</span>
        <svg viewBox="0 0 400 32" fill="none" stroke="currentColor" stroke-linecap="round">
          <path pathLength="1" d="M8 26Q162 -2 392 12" stroke-width="7" />
          <path pathLength="1" d="M238 22Q302 16 364 22" stroke-width="4" />
        </svg>
      </span>
    </h2>
    <p v-if="preview" class="text-sm">{{ $t('recap.preview') }}</p>
  </div>
</template>

<script setup>
import { star, pad, heart } from './recapShapes.js';
import logo from '../assets/newAssets/GamenoteMainLogo.png';

defineProps({ year: { type: Number, required: true }, preview: Boolean });

const marks = [
  { x: '13%', y: '22%', path: pad },
  { x: '79%', y: '15%', path: star },
  { x: '90%', y: '26%', path: heart },
  { x: '7%', y: '59%', path: star },
  { x: '10%', y: '80%', path: heart },
  { x: '91%', y: '77%', path: pad },
  { x: '31%', y: '11%', path: star },
  { x: '69%', y: '84%', path: star },
];
</script>

<style scoped>
.recap-hero {
  position: relative;
  isolation: isolate;
  min-width: 0;
  padding-bottom: clamp(3rem, 9dvh, 5rem);
}
.arcade {
  position: absolute;
  inset: 0;
  z-index: -1;
  overflow: hidden;
  color: var(--recap-ink-1);
  background: radial-gradient(ellipse at 50% 95%, color-mix(in oklab, currentColor 18%, transparent), transparent 65%);
}
.floor {
  position: absolute;
  bottom: 0;
  width: 100%;
  height: 19%;
  left: 0;
  opacity: .38;
  mask-image: linear-gradient(transparent, black 80%);
}
.mark {
  position: absolute;
  width: clamp(1rem, 3vw, 2rem);
  translate: -50% -50%;
  rotate: -14deg;
  opacity: .75;
}
.mark:nth-child(odd) { width: 1.1rem; color: var(--recap-ink-3); rotate: 12deg; }
.mark:nth-child(4), .mark:nth-child(6) { color: #fa567e; }
@media (height < 600px) {
  .recap-hero { gap: .75rem; }
  .intro-logo { width: 3rem; }
}
.intro-logo { filter: drop-shadow(0 6px 12px color-mix(in oklab, var(--recap-ink-2) 28%, transparent)); }
.year-stage {
  position: relative;
  margin-bottom: 1.5rem;
  rotate: -4deg;
  filter: drop-shadow(0 .35rem color-mix(in oklab, var(--recap-ink-2) 20%, transparent));
}
.year-stage svg {
  position: absolute;
  width: 96%;
  top: 100%;
  left: 2%;
  color: var(--recap-ink-1);
}
@media (prefers-reduced-motion: no-preference) {
  .year-stage { animation: year-pop .75s .1s cubic-bezier(.2,.8,.25,1) backwards; }
  .year-stage path { stroke-dasharray: 1; animation: draw .45s .58s ease-out backwards; }
  .year-stage path + path { animation-delay: .8s; }
  .mark { animation: twinkle 1s var(--delay) ease-out backwards; }
  .floor { animation: horizon .9s ease-out backwards; }
}
@keyframes year-pop {
  0% { opacity: 0; transform: translateY(28%) scale(.6) rotate(9deg); }
  55% { opacity: 1; transform: translateY(-4%) scale(1.06) rotate(-2deg); }
  80% { transform: scale(.98); }
}
@keyframes draw { from { stroke-dashoffset: 1; } }
@keyframes twinkle {
  0% { opacity: 0; transform: scale(0) rotate(-45deg); }
  55% { transform: scale(1.25); }
}
@keyframes horizon { from { transform: translateY(45%); opacity: 0; } }
.recap-year {
  display: block;
  font-size: clamp(5.5rem, min(28vw, 28dvh), 14rem);
  font-weight: 1000;
  line-height: .96;
  letter-spacing: -.055em;
  padding-inline-end: .09em;
  color: var(--recap-ink-0);
}
@supports (background-clip: text) or (-webkit-background-clip: text) {
  .recap-year {
    background-image:
      radial-gradient(ellipse at 37% 40%, var(--recap-ink-1) 8%, transparent 55%),
      radial-gradient(ellipse at 67% 63%, var(--recap-ink-2) 8%, transparent 59%),
      linear-gradient(132deg, var(--recap-ink-3) 5%, var(--recap-ink-0) 42%, var(--recap-ink-1) 72%, var(--recap-ink-2));
    background-size: 205% 195%, 195% 220%, 215% 195%;
    background-position: 5% 18%, 95% 82%, 10% 12%;
    -webkit-background-clip: text;
    background-clip: text;
    color: transparent;
  }
  @media (prefers-reduced-motion: no-preference) {
    .recap-year { animation: recap-color-drift 7s cubic-bezier(.35, .08, .55, .94) infinite; }
  }
}
@keyframes recap-color-drift {
  0%, 100% { background-position: 5% 18%, 95% 82%, 10% 12%; }
  24% { background-position: 98% 18%, 2% 82%, 92% 12%; }
  48% { background-position: 98% 100%, 2% 0, 92% 92%; }
  70% { background-position: 30% 59%, 72% 21%, 55% 78%; }
  87% { background-position: 0 57%, 100% 51%, 1% 41%; }
}
@media (forced-colors: active) {
  .recap-year { animation: none; background: none; color: CanvasText; }
}
</style>

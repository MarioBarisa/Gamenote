<template>
  <div class="recap-hero flex flex-col items-center justify-center text-center gap-5 p-6 sm:p-10">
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
import logo from '../assets/newAssets/GamenoteMainLogo.png';

defineProps({ year: { type: Number, required: true }, preview: Boolean });

</script>

<style scoped>
.recap-hero {
  position: relative;
  isolation: isolate;
  min-width: 0;
  padding-bottom: clamp(3rem, 9dvh, 5rem);
}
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
}
@keyframes year-pop {
  0% { opacity: 0; transform: translateY(28%) scale(.6) rotate(9deg); }
  55% { opacity: 1; transform: translateY(-4%) scale(1.06) rotate(-2deg); }
  80% { transform: scale(.98); }
}
@keyframes draw { from { stroke-dashoffset: 1; } }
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

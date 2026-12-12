<template>
  <div class="sky" aria-hidden="true">
    <svg class="stars" viewBox="0 0 800 160" fill="currentColor">
      <path d="M56 42h5v5h-5z M231 81h4v4h-4z M342 25h5v5h-5z M480 65h4v4h-4z M615 125h5v5h-5z M760 34h4v4h-4z" />
      <path class="spark" fill="var(--mint)" d="M89 105h5v5h-5z M186 18h4v4h-4z M317 66h5v5h-5z M537 94h4v4h-4z M672 24h5v5h-5z M736 125h5v5h-5z" />
      <path :d="star" transform="translate(126 42) scale(.8)" fill="var(--mint)" />
      <path :d="pad" transform="translate(265 28) rotate(14) scale(.5)" fill="var(--violet)" />
      <path :d="star" class="spark" transform="translate(402 68) scale(.55)" fill="var(--gold)" />
      <path :d="heart" class="float" transform="translate(564 27) rotate(-12) scale(.72)" fill="var(--pink)" />
      <path :d="star" transform="translate(670 61) scale(.9)" fill="var(--violet)" />
    </svg>
    <svg class="meteor" viewBox="0 0 64 12" fill="currentColor">
      <path d="M0 4h4V0h4v4h4v4H8v4H4V8H0Z" />
      <path opacity=".6" d="M14 4h18v4H14Z" />
      <path opacity=".3" d="M36 4h10v4H36Zm16 0h4v4h-4Z" />
    </svg>
    <svg class="hills" viewBox="0 0 800 128" preserveAspectRatio="none" :fill="`url(#${ridgeId})`">
      <defs>
        <linearGradient :id="ridgeId">
          <stop stop-color="var(--recap-sky)" />
          <stop offset=".34" stop-color="var(--violet)" />
          <stop offset=".72" stop-color="var(--mint)" />
          <stop offset="1" stop-color="var(--recap-glow)" />
        </linearGradient>
      </defs>
      <g shape-rendering="crispEdges">
        <path opacity=".32" d="M0 54H32V38H48V22H64V6H96V22H112V38H128V54H160V70H208V54H224V38H256V54H272V70H304V86H352V102H464V86H496V70H512V54H544V70H576V86H656V70H688V54H704V38H720V22H752V38H768V54H800V128H0Z" />
        <path opacity=".48" d="M0 38H16V54H32V70H64V86H112V70H144V54H176V70H192V86H224V102H288V118H496V102H560V86H592V70H624V86H640V102H688V86H720V70H752V54H784V38H800V128H0Z" />
      </g>
      <g class="pixels" fill="var(--mint)">
        <path d="M32 17h6v6h-6z M128 35h5v5h-5z M301 46h6v6h-6z M498 49h5v5h-5z M760 11h6v6h-6z" />
        <path fill="var(--pink)" d="M203 27h6v6h-6z M359 79h5v5h-5z M550 25h6v6h-6z M699 39h5v5h-5z" />
      </g>
      <path :d="heart" transform="translate(163 15) rotate(12) scale(.55)" fill="var(--pink)" />
      <path :d="star" class="spark" transform="translate(414 57) scale(.72)" fill="var(--gold)" />
      <path :d="pad" transform="translate(632 23) rotate(-14) scale(.65)" fill="var(--mint)" />
    </svg>
  </div>
</template>

<script setup>
import { useId } from 'vue';
import { star, pad, heart } from './recapShapes.js';

const ridgeId = useId();
</script>

<style>
@property --recap-sky {
  syntax: "<color>";
  inherits: true;
  initial-value: #5588ff;
}
@property --recap-glow {
  syntax: "<color>";
  inherits: true;
  initial-value: #38dfed;
}
</style>

<style scoped>
.sky {
  --mint: #36dacc;
  --violet: #9884ff;
  --gold: #ffb643;
  --pink: #fa567e;
  position: absolute;
  inset: 0;
  overflow: hidden;
  pointer-events: none;
  z-index: -1;
  background:
    radial-gradient(ellipse 52% 13rem at 5% 0, color-mix(in oklab, var(--recap-sky) 26%, transparent), transparent),
    radial-gradient(ellipse 55% 11rem at 60% -3rem, color-mix(in oklab, var(--mint) 20%, transparent), transparent),
    radial-gradient(ellipse 44% 15rem at 100% 0, color-mix(in oklab, var(--violet) 27%, transparent), transparent),
    radial-gradient(ellipse 65% 12rem at 85% 100%, color-mix(in oklab, var(--recap-glow) 24%, transparent), transparent),
    radial-gradient(ellipse 60% 10rem at 5% 100%, color-mix(in oklab, var(--pink) 19%, transparent), transparent);
}
.stars { width: 100%; opacity: .8; color: var(--recap-ink-1); }
.hills {
  position: absolute;
  left: 0;
  bottom: 0;
  width: 100%;
  height: min(16vw, 8rem);
  opacity: .78;
}
@media (width < 640px), (height < 800px) {
  .stars { mask-image: linear-gradient(90deg, transparent 40%, black 85%); }
  .hills { opacity: var(--hill-opacity, .45); height: min(16vw, 4rem); }
}
@media (prefers-reduced-motion: no-preference) {
  .meteor {
    position: absolute;
    top: 0;
    right: 4%;
    width: 3.5rem;
    color: var(--recap-ink-1);
    animation: shooting-star 8.4s 1.68s linear infinite both;
  }
  .stars { animation: drift 10.8s ease-in-out infinite alternate; }
  .hills g:first-of-type path:first-child { transform-origin: center; animation: drift 16.8s ease-in-out infinite alternate-reverse; }
  .spark { animation: twinkle 3.36s ease-in-out infinite alternate; }
  .float { animation: float-heart 3.6s ease-in-out infinite alternate; }
  .pixels { animation: rise 5.4s ease-in-out infinite; }
}
@media (prefers-reduced-motion: reduce) {
  .meteor { display: none; }
}
@keyframes shooting-star {
  0% { opacity: 0; transform: translate(60%, -100%) rotate(-18deg); }
  3% { opacity: .9; }
  12%, 100% { opacity: 0; transform: translate(-330%, 540%) rotate(-18deg); }
}
@keyframes drift {
  from { transform: scale(1.04) translateX(-1%); }
  to { transform: scale(1.04) translateX(1%); }
}
@keyframes twinkle { from { opacity: .25; } to { opacity: 1; } }
@keyframes float-heart { to { translate: 0 7px; } }
@keyframes rise {
  from { opacity: 0; transform: translateY(14px); }
  40%, 65% { opacity: 1; }
  to { opacity: 0; transform: translateY(-12px); }
}
@media (forced-colors: active) {
  .sky { display: none; }
}
</style>

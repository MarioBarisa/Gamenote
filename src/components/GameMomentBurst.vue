<template>
  <span class="burst pointer-events-none absolute inset-0" aria-hidden="true">
    <i v-for="(spark, index) in sparks" :key="index" :style="spark">
      <svg v-if="wish || (!playing && index % 3 === 0)" viewBox="0 0 32 32" fill="currentColor">
        <path :d="wish ? heart : star" />
      </svg>
    </i>
  </span>
</template>

<script setup>
import { star, heart } from './recapShapes.js';

const props = defineProps({ effect: { type: String, required: true } });
const perfect = props.effect === 'perfect';
const playing = props.effect === 'playing';
const wish = props.effect === 'wishlist';
const count = { perfect: 32, completed: 24, playing: 16, wishlist: 5, added: 7 }[props.effect];
const sparks = Array.from({ length: count }, (_, index) => {
  const side = index % 2 ? 1 : -1;
  const second = perfect && index >= 16;
  const spread = 19 + index * 23 % (count >= 24 ? 78 : 30);
  const height = 18 + index * 17 % (count >= 24 ? 44 : 22);
  return {
    '--x': (wish ? (index - 2) * 21 : side * spread) + 'px',
    '--y': -height + 'px',
    '--turn': side * (120 + index * 29 % 240) + 'deg',
    '--delay': `calc(var(--reveal) + ${(second ? 550 : 70) + index * 47 % 110}ms)`,
    '--time': (perfect ? 1070 : 930) + index * 59 % 320 + 'ms',
    '--tilt': (playing ? index % 8 * 13 - 43 : side * (index % 8 * 6 - 21)) + 'deg',
    '--side': side,
  };
});
</script>

<style scoped>
.burst { display: none; }
@media (prefers-reduced-motion: no-preference) {
  .burst { display: block; }
  .burst i {
    --time: 930ms;
    --delay: 0ms;
    --tilt: 0deg;
    --side: 1;
    --x: 0px;
    --y: 0px;
    --turn: 0deg;
    position: absolute;
    left: 50%;
    top: 12%;
    translate: -50% -50%;
    width: 11px;
    height: 5px;
    border-radius: 2px;
    animation: pop var(--time) var(--delay) both;
  }
  .burst i:empty { background: currentColor; }
  .burst i:nth-child(3n+1) {
    width: 17px;
    height: 17px;
    color: color-mix(in oklab, currentColor 74%, white);
  }
  .burst i:nth-child(3n) {
    width: 6px;
    height: 6px;
    color: color-mix(in oklab, currentColor 84%, black);
  }
  [data-moment="playing"] .burst i {
    top: 50%;
    left: 42%;
    height: 14px;
    width: 2px;
    border-radius: 100%;
    box-shadow: 0 0 4px currentColor;
    animation: discharge .46s var(--delay) both;
  }
  [data-moment="playing"] .burst i:nth-child(n+9) {
    animation-delay: calc(var(--delay) + .28s);
    height: 10px;
  }
  [data-moment="wishlist"] .burst i {
    width: 10px;
    height: 10px;
    animation: float-heart 1.1s var(--delay) both;
  }
}
@keyframes discharge {
  0% { opacity: 0; transform: rotate(var(--tilt)) translateY(calc(var(--side) * 15px)) scaleY(.1); }
  26% { opacity: 1; }
  100% { opacity: 0; transform: rotate(var(--tilt)) translateY(var(--x)) scaleY(1.35); }
}
@keyframes float-heart {
  0% { opacity: 0; transform: scale(.2); }
  35% { opacity: 1; transform: translate(calc(var(--x) * .73), calc(var(--y) * .62)) rotate(var(--tilt)); }
  100% { opacity: 0; transform: translate(var(--x), var(--y)) scale(.65); }
}
@keyframes pop {
  0% { opacity: 0; transform: scale(.2); animation-timing-function: ease-out; }
  13% { opacity: 1; }
  32% { transform: translate(calc(var(--x) * .78), var(--y)) rotate(calc(var(--turn) * .45)); animation-timing-function: ease-in; }
  65% { opacity: 1; }
  100% { opacity: 0; transform: translate(var(--x), 2.4rem) rotate(var(--turn)) scale(.5); }
}
</style>

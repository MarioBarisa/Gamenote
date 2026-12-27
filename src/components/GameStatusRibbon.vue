<template>
  <span aria-hidden="true" :data-moment="effect" :class="[accent, { 'local-effect': local }]"
    :style="{ '--duration': duration + 'ms' }" class="ribbon pointer-events-none isolate inline-flex items-center rounded-full">
    <GameMomentBurst v-if="['perfect', 'completed', 'playing', 'wishlist', 'added'].includes(effect)" :effect="effect" />
    <span class="shell relative flex h-full items-center overflow-hidden rounded-full bg-current"
      :class="{ 'bg-linear-to-r from-yellow-400 via-amber-400 to-amber-500': effect === 'perfect' }">
      <span class="title overflow-hidden font-extrabold whitespace-pre" :class="ink">
        <span v-for="(letter, i) in title" :key="i" class="inline-block" :style="{ '--i': i }">{{ letter }}</span>
      </span>
    </span>
    <span class="medallion absolute left-0 grid place-items-center rounded-full bg-current">
      <span class="emblem relative grid size-4/5 place-items-center rounded-full bg-current" :class="ink">
        <GamenoteLogo class="brand absolute w-3/5" :class="accent" />
        <AchievementIcon v-if="icons[effect]" :name="icons[effect]" class="glyph size-[70%]" :class="accent" />
        <svg v-else class="glyph size-[70%]" :class="accent" viewBox="0 0 24 24" fill="none" stroke="currentColor"
          stroke-width="3" stroke-linecap="round">
          <path :d="paths[effect]" />
        </svg>
      </span>
    </span>
  </span>
</template>

<script setup>
import { computed } from 'vue';
import { GAME_STATUS_MAP, GAME_STATUS_SELECT_CLASS } from '../constants/gameStatus.js';
import { t } from '../i18n/index.js';
import AchievementIcon from './AchievementIcon.vue';
import GamenoteLogo from './GamenoteLogo.vue';
import GameMomentBurst from './GameMomentBurst.vue';

const props = defineProps({
  local: Boolean,
  effect: { type: String, required: true },
  duration: { type: Number, required: true },
});

// Svaka promjena stvara novu traku.
const accent = {
  ...GAME_STATUS_SELECT_CLASS,
  backlog: 'text-base-200',
  perfect: 'text-yellow-400',
  added: 'text-primary',
}[props.effect];
const title = computed(() => {
  if (props.effect === 'perfect') return '100%';
  if (props.effect === 'added') return t('ux.added');
  return GAME_STATUS_MAP[props.effect].label;
});
const icons = { wishlist: 'banner', backlog: 'bookmark', playing: 'lightning', completed: 'check', perfect: 'trophy' };
const paths = { added: 'M12 5v14M5 12h14', paused: 'M8 5v14M16 5v14', dropped: 'M6 6l12 12M18 6 6 18' };
const ink = {
  wishlist: 'text-accent-content', backlog: 'text-base-content', playing: 'text-primary-content',
  paused: 'text-warning-content', dropped: 'text-error-content', completed: 'text-success-content',
  perfect: 'text-amber-950', added: 'text-primary-content',
}[props.effect];
</script>

<style scoped>
.ribbon {
  --disc: 2.25rem;
  --reveal: calc(var(--duration) * .14);
  --kick: 1.08;
  height: var(--disc);
  width: max-content;
  max-width: 94vw;
  font-size: .875rem;
  line-height: 1.5rem;
  transform-origin: calc(var(--disc) / 2) center;
}
.local-effect {
  max-width: calc(100vw - 7.5rem);
  margin-top: calc((var(--disc) + 1px) / -2);
}
.local-effect .shell { pointer-events: auto; }
[data-moment="wishlist"] { --disc: 2rem; }
[data-moment="playing"] { --disc: 2.625rem; --kick: 1.14; font-size: 1rem; }
[data-moment="completed"] { --disc: 3rem; --kick: 1.2; font-size: 1rem; }
[data-moment="perfect"] { --disc: 3.125rem; --kick: 1.24; font-size: 1.375rem; }
.shell {
  padding-inline: calc(var(--disc) + .55rem) .875rem;
  transform-origin: inherit;
}
[data-moment="backlog"] .shell {
  box-shadow: inset 0 0 0 1px color-mix(in oklab, var(--color-base-content) 25%, transparent);
}
.medallion { width: var(--disc); height: var(--disc); }
.brand { display: none; }

@media (prefers-reduced-motion: no-preference) {
  .ribbon { animation: unlock var(--duration) both; }
  .shell { animation: extend var(--duration) both; }
  .shell::after {
    content: "";
    position: absolute;
    inset: 0;
    background: linear-gradient(112deg, transparent 33%, white 48%, transparent 58%);
    animation: gleam var(--duration) both;
  }
  .medallion { animation: strike var(--duration) both; }
  .brand { display: block; animation: flip var(--reveal) ease-in both; }
  .glyph { animation: stamp .38s var(--reveal) both; }
  [data-moment="completed"] .glyph { animation: confirm .45s var(--reveal) both; }
  [data-moment="dropped"] .glyph { animation-name: drop; }
  [data-moment="playing"] .glyph { animation-name: bolt; }
  [data-moment="perfect"] .glyph { animation: lift .8s var(--reveal) both; }
  .title { animation: retract var(--duration) both; }
  .title > span {
    --i: 0;
    animation: roll .34s calc(var(--reveal) + var(--i) * 19ms) backwards;
  }
}
@keyframes unlock {
  0% { opacity: 0; transform: scale(.5); }
  7% { opacity: 1; transform: scale(1.1); }
  13%, 90% { opacity: 1; transform: none; }
  100% { opacity: 0; transform: scale(.68); }
}
@keyframes extend {
  0%, 13%, 93%, 100% { clip-path: inset(0 calc(100% - var(--disc)) 0 0 round 5rem); }
  13% { animation-timing-function: cubic-bezier(.16,.76,.25,1); }
  24%, 79% { clip-path: inset(0 0 0 0 round 5rem); }
  24% { transform: scale(1.04,.97); }
  31%, 79% { transform: none; }
  79% { animation-timing-function: cubic-bezier(.65,0,.4,1); }
}
@keyframes strike {
  8%, 29% { transform: none; }
  14% { transform: scale(.86,1.04) rotate(-8deg); }
  21% { transform: scale(var(--kick)) rotate(4deg); }
}
@keyframes flip {
  0%, 58% { transform: none; }
  100% { transform: rotateY(90deg); }
}
@keyframes stamp {
  0% { transform: rotateY(-90deg) scale(.65); }
  60% { transform: scale(1.22); }
  100% { transform: none; }
}
@keyframes confirm {
  0% { clip-path: inset(0 100% 0 0); transform: scale(.72); }
  32% { clip-path: inset(0 58% 0 0); }
  56% { clip-path: inset(0); transform: scale(1.14); }
  100% { clip-path: inset(0); transform: none; }
}
@keyframes bolt {
  0% { transform: translate(22%, -32%) scale(0); }
  55% { transform: translate(-6%, 8%) scale(1.25); }
  100% { transform: none; }
}
@keyframes drop {
  from { opacity: 0; transform: translateY(-45%) rotate(-45deg); }
  to { opacity: 1; transform: none; }
}
@keyframes lift {
  0% { transform: scale(0); }
  35% { transform: translateY(-20%) rotate(-12deg) scale(1.3); }
  65% { transform: rotate(8deg); }
  85% { transform: rotate(-4deg); }
}
@keyframes retract {
  0%, 78% { opacity: 1; transform: none; }
  88%, 100% { opacity: 0; transform: translateX(-1rem); }
}
@keyframes roll {
  0% { transform: translate(-.28em,105%) rotate(-12deg); }
  58% { transform: translateY(-13%); }
  100% { transform: none; }
}
@keyframes gleam {
  0%, 31% { opacity: 0; transform: translateX(-75%); }
  48% { opacity: .26; }
  62%, 100% { opacity: 0; transform: translateX(75%); }
}
</style>

<template>
  <div v-if="effect || awards.length" ref="layer" popover="manual"
    class="pointer-events-none fixed inset-x-0 top-auto bottom-[18dvh] z-50 mx-auto my-0 flex w-fit max-w-[90vw] flex-col items-center gap-2 overflow-visible bg-transparent text-base-content">
    <div v-if="effect" :key="sequence" :data-moment="effect" aria-hidden="true"
      class="moment relative badge badge-lg h-12 gap-2 rounded-full border-2 border-base-100 px-4 font-black shadow-lg"
      :class="styles[effect][0]">
      <span class="text-2xl">{{ styles[effect][1] }}</span>
      <span v-if="effect === 'perfect'">100%</span>
      <span v-else-if="effect === 'added'">{{ $t('ux.added') }}</span>
      <span v-else>{{ GAME_STATUS_MAP[effect].label }}</span>
      <i v-for="n in (effect === 'perfect' ? 12 : 6)" :key="n" class="spark absolute"
        :style="{ '--angle': n * (effect === 'perfect' ? 30 : 60) + 'deg' }"></i>
    </div>
    <div v-if="awards.length" role="status" class="flex flex-wrap justify-center gap-2">
      <span v-for="item in awards" :key="item.id" class="award badge badge-neutral h-auto py-2 font-bold shadow-lg">
        <AchievementIcon :name="item.icon" class="size-6 text-warning" />
        {{ item.title }}
      </span>
    </div>
  </div>
</template>

<script setup>
import { ref, watch, onMounted, onUnmounted } from 'vue';
import { GAME_STATUS_MAP } from '../constants/gameStatus.js';
import { gameMoment, gameAwards, pendingAwards } from '../services/gameMoments.js';
import { getCachedGames } from '../services/libraryCache.js';
import { supabase } from '../supabase.js';
import { useUserStore } from '../stores/user';
import AchievementIcon from './AchievementIcon.vue';

const props = defineProps({ inbox: { type: Object, required: true } });
const styles = {
  added: ['badge-primary', '✚'],
  backlog: ['badge-secondary', '▤'],
  playing: ['badge-primary', '▶'],
  paused: ['badge-warning', 'Ⅱ'],
  dropped: ['badge-error', '↘'],
  wishlist: ['badge-accent', '♥'],
  completed: ['badge-success', '★'],
  perfect: ['badge-warning', '🏆'],
};
const userStore = useUserStore();
const layer = ref(null);
const effect = ref(null);
const awards = ref([]);
const sequence = ref(0);
let effectTimer;
let awardTimer;
let pending = null;

watch(layer, node => node?.showPopover?.());

function reset() {
  pending = null;
  clearTimeout(effectTimer);
  clearTimeout(awardTimer);
  effect.value = null;
  awards.value = [];
}

function showAwards(items) {
  if (!items.length) return;
  clearTimeout(awardTimer);
  awards.value = [...awards.value, ...items.filter(item => !awards.value.some(shown => shown.id === item.id))];
  awardTimer = setTimeout(() => { awards.value = []; }, 2300);
}

async function display({ ownerId, changes, library, awards }) {
  if (!ownerId || ownerId !== userStore.user?.id) return;
  if (awards) return showAwards(awards);
  const effects = changes.map(({ game, previous }) => gameMoment(game, previous));
  const next = ['perfect', 'completed', 'added'].find(key => effects.includes(key)) || effects.find(Boolean);
  if (next) {
    clearTimeout(effectTimer);
    sequence.value++;
    effect.value = next;
    effectTimer = setTimeout(() => { effect.value = null; }, next === 'perfect' ? 1600 : 1100);
  }

  const relevant = changes.some(({ game, previous }) => !previous ||
    Number(game.play_time) > Number(previous.play_time) ||
    (Number(game.rating) === 5 && Number(previous.rating) !== 5) ||
    (game.status === 'completed' && previous.status !== 'completed'));
  const totp = userStore.user.factors?.some(factor => factor.factor_type === 'totp' && factor.status === 'verified');
  if (pending) {
    pending.push({ changes, totp });
    return;
  }
  if (!relevant) return;
  if (library) return showAwards(gameAwards(library, changes, totp));

  const actions = [{ changes, totp }];
  pending = actions;
  let games;
  try {
    games = await getCachedGames(supabase, ownerId);
    if (pending !== actions || ownerId !== userStore.user?.id) return;
  } catch {
    return;
  } finally {
    pending = null;
  }
  showAwards(pendingAwards(games, actions));
}

onMounted(() => props.inbox.connect(display));
onUnmounted(reset);
</script>

<style scoped>
@media (prefers-reduced-motion: no-preference) {
  .moment { animation: pop 1.1s both; }
  .award { animation: pop 2.3s both; }
  [data-moment="perfect"] { animation-duration: 1.6s; }
  [data-moment="playing"] { --entry: translateX(-2rem); }
  [data-moment="paused"] { --entry: scaleX(1.25); }
  [data-moment="dropped"] { --entry: translateY(-2rem) rotate(-12deg); }
  [data-moment="wishlist"] { --entry: translateY(1rem) scale(.5); }
  [data-moment="backlog"] { --entry: translateY(-1rem); }
  .spark {
    left: 50%;
    top: 50%;
    width: .65rem;
    height: .65rem;
    background: var(--color-accent);
    clip-path: polygon(50% 0, 64% 36%, 100% 50%, 64% 64%, 50% 100%, 36% 64%, 0 50%, 36% 36%);
    animation: burst .65s .1s both;
  }
  .spark:nth-child(2n) { background: var(--color-warning); }
  .spark:nth-child(3n) { background: var(--color-primary); }
  [data-moment="perfect"] .spark:nth-child(odd) { animation-delay: .4s; }
}
@keyframes pop {
  0% { opacity: 0; transform: var(--entry, scale(.55) rotate(-10deg)); }
  18% { opacity: 1; transform: scale(1.08) rotate(3deg); }
  32%, 78% { opacity: 1; transform: none; }
  100% { opacity: 0; transform: translateY(-.75rem); }
}
@keyframes burst {
  from { opacity: 0; transform: rotate(var(--angle)) translateY(1rem); }
  35% { opacity: 1; }
  to { opacity: 0; transform: rotate(var(--angle)) translateY(5rem) scale(.3); }
}
</style>

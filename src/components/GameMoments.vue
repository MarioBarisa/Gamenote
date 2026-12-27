<template>
  <div v-if="(effect && !anchor) || awards.length" ref="layer" popover="manual"
    class="pointer-events-none fixed inset-x-0 top-auto bottom-[calc(7rem+env(safe-area-inset-bottom))] z-50 mx-auto my-0 flex h-fit w-fit max-w-[94vw] flex-col-reverse items-center gap-2 lg:left-auto lg:right-6 lg:bottom-6 lg:items-end overflow-visible border-0 bg-transparent p-0 text-base-content">
    <GameStatusRibbon v-if="effect && !anchor" :key="sequence" class="relative" :effect="effect" :duration="duration" />
    <div v-if="awards.length" role="status" class="flex max-w-sm flex-wrap justify-center gap-2 lg:justify-end">
      <span v-for="item in awards" :key="item.id" class="award badge badge-neutral h-auto py-2 font-bold shadow-lg">
        <AchievementIcon :name="item.icon" class="size-6 text-warning" />
        {{ item.title }}
      </span>
    </div>
  </div>
  <Teleport v-if="effect && anchor" :to="anchor">
    <GameStatusRibbon :key="sequence" local class="absolute left-0 top-1/2 z-10"
      :effect="effect" :duration="duration" />
  </Teleport>
</template>

<script setup>
import { computed, ref, shallowRef, watch, onMounted, onUnmounted } from 'vue';
import { gameMoment, gameMomentEnabled, gameAwards, pendingAwards } from '../services/gameMoments.js';
import { fetchUserRows } from '../services/libraryData.js';
import { supabase } from '../supabase.js';
import { useUserStore } from '../stores/user';
import { useThemeStore } from '../stores/theme.js';
import GameStatusRibbon from './GameStatusRibbon.vue';
import AchievementIcon from './AchievementIcon.vue';

const props = defineProps({ inbox: { type: Object, required: true } });
const durations = {
  wishlist: 1450, backlog: 1550, dropped: 1600, paused: 1650,
  added: 1750, playing: 1950, completed: 2450, perfect: 2850,
};
const userStore = useUserStore();
const theme = useThemeStore();
const layer = ref(null);
const effect = ref(null);
const duration = computed(() => durations[effect.value]);
const anchor = shallowRef(null);
const awards = ref([]);
const sequence = ref(0);
let controller;
let effectTimer;
let awardTimer;
let pending = null;

watch(layer, node => node?.showPopover?.());

function clearEffect() {
  clearTimeout(effectTimer);
  effect.value = null;
  anchor.value = null;
}

function clearAwards() {
  controller?.abort();
  pending = null;
  clearTimeout(awardTimer);
  awards.value = [];
}

watch(() => theme.animationsEnabled, enabled => {
  if (!enabled) clearAwards();
});
watch(() => effect.value && !gameMomentEnabled(effect.value, theme), disabled => {
  if (disabled) clearEffect();
});

function showAwards(items) {
  if (!theme.animationsEnabled || !items.length) return;
  clearTimeout(awardTimer);
  awards.value = [...awards.value, ...items.filter(item => !awards.value.some(shown => shown.id === item.id))];
  awardTimer = setTimeout(() => { awards.value = []; }, 2300);
}

function visibleStatus(button) {
  if (!button?.isConnected) return false;
  const rect = button.getBoundingClientRect();
  return button.contains(document.elementFromPoint(rect.x + rect.width / 2, rect.y + rect.height / 2));
}

async function display({ ownerId, changes, library, awards, statusTarget }) {
  if (!ownerId || ownerId !== userStore.user?.id) return;
  if (awards) return showAwards(awards);
  const effects = changes.map(({ game, previous }) => gameMoment(game, previous))
    .filter(name => gameMomentEnabled(name, theme));
  const next = ['perfect', 'completed', 'added'].find(key => effects.includes(key)) || effects.find(Boolean);
  if (next) {
    clearTimeout(effectTimer);
    sequence.value++;
    anchor.value = visibleStatus(statusTarget) ? statusTarget : null;
    effect.value = next;
    effectTimer = setTimeout(clearEffect, duration.value);
  }

  if (!theme.animationsEnabled) return;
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
  controller = new AbortController();
  let games;
  try {
    games = await fetchUserRows(supabase, 'games', ownerId, {
      columns: 'id,status,play_time,rating', signal: controller.signal,
    });
    if (pending !== actions || ownerId !== userStore.user?.id) return;
  } catch {
    return;
  } finally {
    if (pending === actions) pending = null;
  }
  showAwards(pendingAwards(games, actions));
}

onMounted(() => props.inbox.connect(display));
onUnmounted(() => {
  clearEffect();
  clearAwards();
});
</script>

<style scoped>
@media (prefers-reduced-motion: no-preference) {
  .award { animation: arrive 2.3s both; }
}
@keyframes arrive {
  0% { opacity: 0; transform: translateY(1.4rem) scale(.9); }
  17% { opacity: 1; transform: translateY(-.18rem); }
  26%, 80% { opacity: 1; transform: none; }
  100% { opacity: 0; transform: translateY(.6rem) scale(.96); }
}
</style>

<template>
  <div v-if="recap.available && !dismissed" class="recap-entry">
    <div v-if="banner" class="alert alert-info alert-soft alert-vertical sm:alert-horizontal mb-6 relative pr-12" role="status">
      <GamenoteLogo class="size-7 shrink-0" />
      <span class="font-semibold">{{ $t(recap.preview ? 'recap.preview' : 'recap.ready', { year: recap.year }) }}</span>
      <button ref="trigger" class="btn btn-primary btn-sm sm:ms-auto" type="button" @click="open = true">{{ $t('recap.open') }}</button>
      <button class="btn btn-ghost btn-circle btn-sm absolute top-2 end-2" type="button" :aria-label="$t('recap.dismiss')" @click="dismiss">
        <XIcon />
      </button>
    </div>
    <button v-else ref="trigger" class="btn btn-outline w-full" type="button" @click="open = true">{{ $t('recap.open') }}</button>
    <RecapModal v-if="open" @close="close" />
  </div>
</template>

<script setup>
import { computed, defineAsyncComponent, nextTick, ref, watch } from 'vue';
import GamenoteLogo from './GamenoteLogo.vue';
import XIcon from './RecapCloseIcon.vue';
import { useUserStore } from '../stores/user.js';
import { useRecapStore } from '../stores/recap.js';
import { recapDismissalKey } from '../services/recap.js';

const RecapModal = defineAsyncComponent(() => import('./RecapModal.vue'));
const props = defineProps({ banner: Boolean });
const user = useUserStore();
const recap = useRecapStore();
const trigger = ref(null);
const open = ref(false);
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

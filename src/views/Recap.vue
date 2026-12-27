<template>
  <section class="mx-auto max-w-4xl sm:my-8 min-w-0">
    <h1 class="sr-only">{{ $t('recap.title') }}</h1>
    <div class="recap-frame rounded-box bg-base-100 shadow-xl overflow-hidden">
      <RecapExperience v-if="isOwner && recap.review" :review="recap.review"
        :account-label="accountLabel" :avatar-url="user.user?.user_metadata?.avatar_url" />
      <RecapState v-else :state="isOwner ? recap.reviewState : state" @retry="retry" />
    </div>
  </section>
</template>

<script setup>
import { ref, watch } from 'vue';
import { useRoute } from 'vue-router';
import RecapExperience from '../components/RecapExperience.vue';
import RecapState from '../components/RecapState.vue';
import { usePageTitle } from '../composables/usePageTitle.js';
import { t } from '../i18n/index.js';
import { loadShareSettings } from '../services/libraryShare.js';
import { recapAccountLabel, recapSlug } from '../services/recap.js';
import { useRecapStore } from '../stores/recap.js';
import { useUserStore } from '../stores/user.js';

const route = useRoute();
const user = useUserStore();
const recap = useRecapStore();
const state = ref('idle');
const isOwner = ref(false);
const accountLabel = ref('');
const attempt = ref(0);

usePageTitle(() => isOwner.value && recap.review ? t('recap.edition', { year: recap.review.year }) : null, ['recap']);

watch(() => recap.reviewState, state => {
  if (isOwner.value && state === 'idle') recap.loadReview();
});

function retry() {
  if (isOwner.value) recap.loadReview();
  else attempt.value++;
}

watch([() => user.user?.id, () => route.params.username, () => recap.year, attempt],
  async ([id, username, year], _, onCleanup) => {
    isOwner.value = false;
    accountLabel.value = '';
    state.value = 'ready';
    if (!id || !username || year == null) return;
    const controller = new AbortController();
    onCleanup(() => controller.abort());
    state.value = 'loading';
    try {
      const settings = await loadShareSettings(id, controller.signal);
      if (controller.signal.aborted) return;
      isOwner.value = username === recapSlug(settings);
      state.value = 'ready';
      if (isOwner.value) {
        accountLabel.value = recapAccountLabel(settings, user.user?.email);
        await recap.loadReview();
      }
    } catch {
      if (!controller.signal.aborted) state.value = 'error';
    }
  }, { immediate: true, flush: 'sync' });
</script>

<style scoped>
.recap-frame {
  --recap-height: min(52rem, 82dvh);
  min-height: var(--recap-height);
}
@media (width < 64rem) {
  .recap-frame { --recap-height: max(12rem, calc(100dvh - 12.75rem - env(safe-area-inset-bottom, 0px))); }
}
</style>

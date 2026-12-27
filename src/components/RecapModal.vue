<template>
  <AppModal class="recap-dialog" :label="$t('recap.edition', { year: recap.year })" @close="$emit('close')" @keydown="experience?.navigateKeys($event)">
    <div class="modal-box recap-box flex flex-col w-full max-w-3xl p-0 lg:max-w-[52rem]">
      <header class="recap-header flex shrink-0 items-center justify-between gap-3 px-4 py-2 sm:px-6 border-b border-base-300">
        <RouterLink v-if="slug" class="link text-sm" :to="{ name: 'recap', params: { username: slug } }" @click="$emit('close')">
          {{ $t('recap.fullPage') }}
        </RouterLink>
        <span v-else class="text-sm">{{ $t('recap.title') }}</span>
        <form method="dialog">
          <button autofocus class="btn btn-ghost btn-circle btn-sm" type="submit" :aria-label="$t('common.closeLabel')"><XIcon /></button>
        </form>
      </header>
      <RecapExperience v-if="recap.review" ref="experience" :review="recap.review"
        :account-label="accountLabel" :avatar-url="user.user?.user_metadata?.avatar_url" />
      <RecapState v-else :state="recap.reviewState" @retry="recap.loadReview()" />
    </div>
    <form method="dialog" class="modal-backdrop"><button tabindex="-1" aria-hidden="true">{{ $t('common.closeLabel') }}</button></form>
  </AppModal>
</template>

<script setup>
import { computed, onScopeDispose, ref, watch } from 'vue';
import AppModal from './AppModal.vue';
import XIcon from './RecapCloseIcon.vue';
import RecapState from './RecapState.vue';
import RecapExperience from './RecapExperience.vue';
import { recapAccountLabel, recapSlug } from '../services/recap.js';
import { loadShareSettings } from '../services/libraryShare.js';
import { useRecapStore } from '../stores/recap.js';
import { useUserStore } from '../stores/user.js';

defineEmits(['close']);
const recap = useRecapStore();
const user = useUserStore();
const settings = ref(null);
const slug = computed(() => settings.value ? recapSlug(settings.value) : '');
const accountLabel = computed(() => settings.value ? recapAccountLabel(settings.value, user.user?.email) : '');
const experience = ref(null);
const controller = new AbortController();
watch(experience, content => content?.focusPage(), { flush: 'post' });
watch(() => recap.reviewState, state => {
  if (state === 'idle') recap.loadReview();
});
onScopeDispose(() => controller.abort());
recap.loadReview();
if (user.user?.id) {
  loadShareSettings(user.user.id, controller.signal).then(result => {
    if (!controller.signal.aborted) settings.value = result;
  }).catch(() => {});
}
</script>

<style scoped>
.recap-box { height: min(52rem, calc(100dvh - 2rem)); }
@media (width >= 64rem) {
  .recap-box { height: min(55rem, calc(100dvh - 1.5rem)); }
}
@media (width < 640px) {
  .recap-dialog { width: 100vw; overflow: hidden; }
  .recap-box { height: 100dvh; width: 100%; max-height: 100dvh; max-width: 100%; margin: 0; border-radius: 0; }
  .recap-header { padding-top: max(.5rem, env(safe-area-inset-top)); }
}
@media (prefers-reduced-motion: reduce) {
  .recap-box { transition: none; }
}
</style>

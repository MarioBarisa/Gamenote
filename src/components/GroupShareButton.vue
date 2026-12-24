<template>
  <button type="button" class="btn btn-outline" :disabled="loading" @click="share">
    <svg class="size-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <path d="M8 10H5v11h14V10h-3M12 15V3m-4 4 4-4 4 4"/>
    </svg>
    {{ $t('groupDetails.shareGroup') }}
  </button>
  <p v-if="message" role="status" class="w-full text-sm">{{ message }}</p>
</template>

<script setup>
import { onBeforeUnmount, ref, watch } from 'vue';
import { t } from '../i18n/index.js';
import { useUserStore } from '../stores/user';
import { loadShareSettings } from '../services/libraryShare.js';
import { shareLink } from '../services/shareLink.js';
import { usernameErrorKey } from '../constants/libraryUsername.js';

const props = defineProps({ group: { type: Object, required: true } });
const store = useUserStore();
const loading = ref(false);
const message = ref('');

let controller;
function resetShare() {
  controller?.abort();
  loading.value = false;
  message.value = '';
}

watch([() => store.user?.id, () => props.group.id], resetShare);
onBeforeUnmount(resetShare);

async function share() {
  const owner = store.user?.id;
  const group = props.group;
  if (loading.value || !owner || group.user_id !== owner) return;
  resetShare();
  controller = new AbortController();
  const { signal } = controller;
  loading.value = true;
  try {
    const { username, share_scope } = await loadShareSettings(owner, signal);
    if (signal.aborted || store.user?.id !== owner || props.group !== group) return;
    if (!['library', 'all'].includes(share_scope) || usernameErrorKey(username)) {
      message.value = t('groupDetails.sharingOff');
      return;
    }
    const query = new URLSearchParams({ tab: 'groups', group: group.id });
    const link = `https://gamenote.eu/${username}?${query}`;
    if (navigator.userActivation?.isActive === false) {
      message.value = t('groupDetails.shareAgain');
      return;
    }
    const copied = await shareLink(link);
    if (!signal.aborted && copied) message.value = t('common.linkCopied');
  } catch {
    if (!signal.aborted) message.value = t('groupDetails.shareError');
  } finally {
    if (!signal.aborted) loading.value = false;
  }
}
</script>

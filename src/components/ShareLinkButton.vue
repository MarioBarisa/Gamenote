<template>
  <button v-if="available" type="button" class="btn btn-sm btn-outline" @click="share">{{ $t('ux.share') }}</button>
  <p v-if="message" role="status" class="text-sm">{{ $t(message) }}</p>
</template>
<script setup>
import { ref } from 'vue';
import { shareLink } from '../services/shareLink.js';

const props = defineProps({ link: { type: String, required: true } });
const available = typeof navigator.share === 'function';
const message = ref('');
async function share() {
  message.value = '';
  try {
    if (await shareLink(props.link)) message.value = 'common.linkCopied';
  } catch {
    message.value = 'ux.shareFailed';
  }
}
</script>

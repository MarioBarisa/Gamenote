<template>
  <a v-if="website" :href="website" class="flex items-center gap-2 min-h-11 text-sm font-semibold hover:underline underline-offset-4 w-full border-t border-base-content/10" target="_blank" rel="noopener noreferrer">
    <svg class="size-4" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><circle cx="12" cy="12" r="9"/><ellipse cx="12" cy="12" rx="4" ry="9"/><path d="M3 12h18"/></svg>
    <span>{{ $t('common.officialWebsite') }}</span>
    <svg class="size-4" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M6 18 18 6M7 6h11v11"/></svg>
  </a>
</template>

<script setup>
import { computed } from 'vue';
import { httpUrl } from '../services/safeContent';

const props = defineProps({ url: String });
const website = computed(() => httpUrl(props.url));
</script>

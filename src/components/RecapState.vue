<template>
  <div class="p-6 sm:p-10">
    <p v-if="['loading', 'idle'].includes(state)" role="status" class="flex items-center gap-3">
      <span class="loading loading-spinner loading-sm" aria-hidden="true"></span>{{ $t('recap.loading') }}
    </p>
    <div v-else-if="state === 'error'" class="alert alert-error alert-vertical sm:alert-horizontal" role="alert">
      <span>{{ $t('recap.failed') }}</span>
      <button type="button" class="btn btn-sm" @click="$emit('retry')">{{ $t('common.tryAgain') }}</button>
    </div>
    <p v-else role="status">{{ $t('recap.unavailable') }}</p>
  </div>
</template>

<script setup>
defineProps({ state: { type: String, required: true } });
defineEmits(['retry']);
</script>

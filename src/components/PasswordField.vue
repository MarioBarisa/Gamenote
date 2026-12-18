<template>
  <div class="relative">
    <input v-bind="$attrs" v-model="value" :type="visible ? 'text' : 'password'" class="pr-12" />
    <button class="btn btn-ghost btn-sm btn-circle absolute top-1 right-1 z-10" type="button"
      :aria-label="token ? $t('ux.token') : $t('common.showPassword')" :aria-pressed="visible" @click="visible = !visible">
      <svg viewBox="0 0 24 24" class="size-5" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
        <path d="M2 12Q12 -4 22 12Q12 28 2 12Z" /><circle cx="12" cy="12" r="3" />
        <path v-if="visible" d="M3 3L21 21" />
      </svg>
    </button>
  </div>
</template>

<script setup>
import { ref, watch } from 'vue';

defineOptions({ inheritAttrs: false });
defineProps({ token: Boolean });
const value = defineModel(String);
const visible = ref(false);
watch(value, text => { if (!text) visible.value = false; });
</script>

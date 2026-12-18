<template>
  <div class="toast toast-top toast-center z-50 max-w-full" role="status" aria-atomic="true">
    <div v-if="notice" class="alert shadow-lg flex gap-2" :class="notice.warning ? 'alert-warning' : 'alert-success'">
      <span>{{ notice.message }}</span>
      <router-link v-if="notice.gameId" :to="'/game/' + notice.gameId" class="link font-semibold" @click="notice = null">{{ $t('ux.open') }}</router-link>
      <button type="button" class="btn btn-circle btn-sm btn-ghost" :aria-label="$t('common.close')" @click="notice = null">✕</button>
    </div>
  </div>
  <button v-if="deep" class="btn btn-circle btn-neutral shadow-lg fixed right-4 bottom-28 lg:bottom-6 z-30" :aria-label="$t('ux.top')" @click="goUp">
    <svg class="size-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M5 12l7-7 7 7M12 5v15"/></svg>
  </button>
</template>
<script setup>
import { onMounted, onUnmounted, ref } from 'vue';
import { notice } from '../services/notice.js';
const deep = ref(false);
function update() { deep.value = window.scrollY > window.innerHeight * 2; }
function goUp() {
  document.getElementById('main-content')?.focus({ preventScroll: true });
  window.scrollTo({ top: 0, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
}
onMounted(() => {
  update();
  window.addEventListener('scroll', update, { passive: true });
});
onUnmounted(() => {
  window.removeEventListener('scroll', update);
  notice.value = null;
});
</script>

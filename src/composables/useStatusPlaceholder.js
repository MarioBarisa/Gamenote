import { t } from '../i18n/index.js';
import { computed, onMounted, onUnmounted, ref } from 'vue';

export function useStatusPlaceholder() {
  return useCompactLabel('common.choose', 'useStatusPlaceholder.chooseAStatus');
}

export function useCompactLabel(shortKey, fullKey) {
  const compact = ref(false);
  let media;

  function update() {
    compact.value = media.matches;
  }

  onMounted(() => {
    media = window.matchMedia('(max-width: 639px)');
    update();
    media.addEventListener('change', update);
  });
  onUnmounted(() => media?.removeEventListener('change', update));

  return computed(() => t(compact.value ? shortKey : fullKey));
}

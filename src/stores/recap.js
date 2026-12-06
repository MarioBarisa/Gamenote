import { defineStore } from 'pinia';
import { onScopeDispose, ref, shallowRef, watch } from 'vue';
import { supabase } from '../supabase.js';
import { hasGamesRealtime, onGamesInvalidated } from '../services/libraryCache.js';
import { activeRecapYear } from '../services/recap.js';
import { useUserStore } from './user.js';

const preview = import.meta.env.DEV && import.meta.env.VITE_RECAP_DEV_PREVIEW === 'true';
const refreshAge = 60_000;

function visibleYear() {
  const now = new Date();
  return activeRecapYear(now) ?? (preview ? now.getFullYear() : null);
}

export const useRecapStore = defineStore('recap', () => {
  const user = useUserStore();
  const year = ref(visibleYear());
  const available = ref(false);
  const review = shallowRef(null);
  const availabilityState = ref('idle');
  const reviewState = ref('idle');
  let availabilityRequest;
  let reviewRequest;
  let availabilityAt = 0;
  let reviewAt = 0;
  let timer;

  function clearReview(keepAvailability = false) {
    availabilityRequest?.abort();
    reviewRequest?.abort();
    availabilityRequest = reviewRequest = undefined;
    availabilityAt = reviewAt = 0;
    if (!keepAvailability) available.value = false;
    review.value = null;
    availabilityState.value = reviewState.value = 'idle';
  }

  function tick() {
    clearTimeout(timer);
    year.value = visibleYear();
    if (user.user?.id) timer = setTimeout(tick, 60000 - Date.now() % 60000);
  }

  function refreshOnVisible() {
    tick();
    const ownerId = user.user?.id;
    if (document.visibilityState !== 'visible' || preview || year.value == null || !ownerId || hasGamesRealtime(ownerId)) return;
    const cutoff = Date.now() - refreshAge;
    if (availabilityState.value === 'ready' && availabilityAt <= cutoff) {
      availabilityState.value = 'idle';
    }
    if (reviewState.value === 'ready' && reviewAt <= cutoff) {
      review.value = null;
      reviewState.value = 'idle';
    }
  }

  watch([() => user.user?.id, year], () => clearReview(), { flush: 'sync' });
  watch(() => user.user?.id, tick, { immediate: true, flush: 'sync' });
  onScopeDispose(onGamesInvalidated(userId => {
    if (!preview && year.value != null && user.user?.id === userId) clearReview(true);
  }));
  if (typeof window !== 'undefined') {
    window.addEventListener('pageshow', refreshOnVisible);
    document.addEventListener('visibilitychange', refreshOnVisible);
    onScopeDispose(() => {
      clearTimeout(timer);
      clearReview();
      window.removeEventListener('pageshow', refreshOnVisible);
      document.removeEventListener('visibilitychange', refreshOnVisible);
    });
  }

  async function loadAvailability() {
    tick();
    if (!user.user?.id || year.value == null || ['loading', 'ready'].includes(availabilityState.value)) return;
    if (preview) {
      available.value = true;
      availabilityState.value = 'ready';
      return;
    }
    const controller = new AbortController();
    availabilityRequest = controller;
    availabilityState.value = 'loading';
    try {
      const { data, error } = await supabase.rpc('get_gamenote_recap', { p_mode: 'availability' }).abortSignal(controller.signal);
      tick();
      if (availabilityRequest !== controller) return;
      if (error || data?.version !== 1) {
        availabilityState.value = 'error';
        return;
      }
      available.value = data.available === true && data.year === year.value;
      availabilityAt = Date.now();
      availabilityState.value = 'ready';
    } catch {
      if (availabilityRequest === controller) availabilityState.value = 'error';
    }
  }

  async function loadReview() {
    tick();
    if (!user.user?.id || year.value == null || ['loading', 'ready'].includes(reviewState.value)) return;
    const controller = new AbortController();
    reviewRequest = controller;
    const requestedYear = year.value;
    reviewState.value = 'loading';
    try {
      const { data, error } = preview
        ? { data: (await import('../services/recapPreview.js')).createRecapPreview(requestedYear) }
        : await supabase.rpc('get_gamenote_recap', { p_mode: 'full' }).abortSignal(controller.signal);
      tick();
      if (reviewRequest !== controller) return;
      if (error || data?.version !== 1) {
        reviewState.value = 'error';
        return;
      }
      available.value = data.available === true && data.year === requestedYear;
      review.value = available.value ? data : null;
      reviewAt = Date.now();
      reviewState.value = 'ready';
    } catch {
      if (reviewRequest === controller) reviewState.value = 'error';
    }
  }

  return { preview, year, available, review, availabilityState, reviewState, loadAvailability, loadReview };
});

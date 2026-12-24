<template>
  <div class="space-y-2">
    <div ref="container" :class="{ 'flex justify-center': renderedSize === 'compact' }"></div>
    <p v-if="state === 'loading'" role="status" class="text-sm text-center">
      <span class="loading loading-spinner loading-xs" aria-hidden="true"></span>
      {{ $t('turnstile.loading') }}
    </p>
    <p v-else-if="state === 'checking'" role="status" class="text-sm text-center">{{ $t('turnstile.checking') }}</p>
    <div v-else-if="problem" class="flex flex-col items-center gap-2 text-center">
      <p role="alert" class="text-error text-sm">{{ problem }}</p>
      <button v-if="siteKey" type="button" class="btn btn-sm btn-outline" @click="reset">{{ $t('turnstile.retry') }}</button>
    </div>
  </div>
</template>

<script>
let scriptLoad;
let scriptAttempt = 0;

function loadTurnstile() {
  if (scriptLoad) return scriptLoad;
  scriptLoad = new Promise((resolve, reject) => {
    const script = document.createElement('script');
    const callback = `gamenoteTurnstileReady${++scriptAttempt}`;
    script.src = `https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit&onload=${callback}`;
    const timeout = setTimeout(fail, 15000);

    function cleanup() {
      if (window[callback] !== ready) return false;
      clearTimeout(timeout);
      script.removeEventListener('error', fail);
      delete window[callback];
      return true;
    }

    function fail() {
      if (!cleanup()) return;
      script.remove();
      reject(new Error('turnstile'));
    }

    function ready() {
      const api = window.turnstile;
      if (typeof api?.render !== 'function') return fail();
      if (cleanup()) resolve(api);
    }

    script.addEventListener('error', fail, { once: true });
    window[callback] = ready;
    document.head.append(script);
  }).catch(error => {
    scriptLoad = undefined;
    throw error;
  });
  return scriptLoad;
}
</script>

<script setup>
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';

const props = defineProps({ action: { type: String, required: true } });
const token = defineModel({ type: String, required: true });
const { locale, t } = useI18n();
const localDev = import.meta.env.DEV && ['localhost', '127.0.0.1', '[::1]'].includes(window.location.hostname);
const siteKey = localDev ? '1x00000000000000000000AA' : import.meta.env.VITE_TURNSTILE_SITE_KEY?.trim();
const container = ref(null);
const renderedSize = ref('compact');
const state = ref(siteKey ? 'loading' : 'unavailable');
let api;
let widgetId;
let widgetVersion = 0;
let resizeObserver;
let resizeFrame;
let active = true;

const problem = computed(() => {
  if (state.value === 'expired') return t('turnstile.expired');
  if (state.value === 'error') return t('turnstile.failed');
  if (state.value === 'unavailable') return t('turnstile.unavailable');
  return '';
});

function invalidate(nextState, version = widgetVersion) {
  if (!active || version !== widgetVersion) return;
  token.value = '';
  state.value = nextState;
}

function widgetSize() {
  return container.value.getBoundingClientRect().width >= 300 ? 'flexible' : 'compact';
}

async function renderWidget() {
  const version = ++widgetVersion;
  invalidate('loading');
  try {
    api = await loadTurnstile();
    if (!active) return;
    state.value = 'checking';
    renderedSize.value = widgetSize();
    widgetId = api.render(container.value, {
      sitekey: siteKey,
      action: props.action,
      language: locale.value,
      appearance: 'always',
      size: renderedSize.value,
      retry: 'never',
      'refresh-expired': 'manual',
      'refresh-timeout': 'manual',
      'response-field': false,
      callback: result => {
        if (!active || version !== widgetVersion) return;
        token.value = result;
        state.value = 'ready';
      },
      'error-callback': () => {
        invalidate('error', version);
        return true;
      },
      'expired-callback': () => invalidate('expired', version),
      'timeout-callback': () => invalidate('expired', version),
      'unsupported-callback': () => invalidate('unavailable', version),
    });
  } catch {
    invalidate('unavailable', version);
  }
}

function replaceWidget() {
  api.remove(widgetId);
  widgetId = undefined;
  renderWidget();
}

function reset() {
  if (!active || !siteKey) return;
  if (widgetId === undefined) return renderWidget();
  invalidate('checking');
  try { api.reset(widgetId); }
  catch { invalidate('error'); }
}

onMounted(() => {
  if (!siteKey) return;
  if (typeof ResizeObserver === 'function') {
    resizeObserver = new ResizeObserver(() => {
      if (resizeFrame !== undefined) return;
      resizeFrame = requestAnimationFrame(() => {
        resizeFrame = undefined;
        if (!active || widgetId === undefined || widgetSize() === renderedSize.value) return;
        replaceWidget();
      });
    });
    resizeObserver.observe(container.value);
  }
  renderWidget();
});
watch(locale, () => {
  if (widgetId !== undefined) replaceWidget();
});
onBeforeUnmount(() => {
  active = false;
  resizeObserver?.disconnect();
  if (resizeFrame !== undefined) cancelAnimationFrame(resizeFrame);
  if (widgetId !== undefined) api.remove(widgetId);
});
defineExpose({ reset });
</script>

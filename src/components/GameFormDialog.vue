<template>
  <dialog ref="dialog" class="modal game-dialog" closedby="closerequest" :aria-label="confirming ? $t('ux.discardTitle') : label"
    @cancel.prevent="requestClose" @click.self="requestClose">
    <div v-show="!confirming" class="modal-box max-w-2xl">
      <slot :request-close="requestClose" />
    </div>
    <div v-if="confirming" class="modal-box max-w-sm">
      <button type="button" class="btn btn-ghost btn-circle btn-sm absolute top-2 right-2" :aria-label="$t('common.close')" @click="answer(false)">✕</button>
      <h3 class="font-bold text-lg pr-7">{{ $t('ux.discardTitle') }}</h3>
      <div class="modal-action flex-wrap gap-2">
        <button type="button" ref="keep" class="btn btn-primary" @click="answer(false)">{{ $t('ux.keep') }}</button>
        <button type="button" class="btn btn-outline btn-error" @click="answer(true)">{{ $t('ux.discard') }}</button>
      </div>
    </div>
  </dialog>
</template>
<script setup>
import { nextTick, onMounted, onBeforeUnmount, ref } from 'vue';
import { onBeforeRouteLeave, onBeforeRouteUpdate } from 'vue-router';

const props = defineProps({ form: { type: Object, required: true }, label: String, busy: Boolean, saved: Boolean });
const emit = defineEmits(['close']);
const dialog = ref(null);
const confirming = ref(false);
const keep = ref(null);
let previousFocus;
let resolveChoice;
function snapshot() {
  return JSON.stringify(props.form, (key, value) => key === 'autoStart' ? undefined : value);
}
const original = snapshot();
function mayLeave() {
  if (props.busy || confirming.value) return false;
  if (props.saved || snapshot() === original) return true;
  previousFocus = document.activeElement;
  confirming.value = true;
  nextTick(() => keep.value?.focus());
  return new Promise(resolve => { resolveChoice = resolve; });
}
function answer(discard) {
  if (!confirming.value) return;
  confirming.value = false;
  if (!discard) nextTick(() => previousFocus?.focus());
  resolveChoice?.(discard);
  resolveChoice = null;
}
async function requestClose() {
  if (confirming.value) return answer(false);
  if (await mayLeave()) emit('close');
}
onBeforeRouteLeave(mayLeave);
onBeforeRouteUpdate((to, from) => to.path === from.path || mayLeave());
onMounted(() => dialog.value.showModal());
onBeforeUnmount(() => {
  answer(false);
  dialog.value?.close();
});
</script>
<style>
.game-dialog .modal-action {
  position: sticky;
  bottom: -1.5rem;
  z-index: 3;
  background: var(--color-base-100);
  padding-block: .75rem max(.75rem, env(safe-area-inset-bottom));
  border-top: 1px solid var(--color-base-300);
  flex-wrap: wrap;
  gap: .5rem;
}
.game-dialog .modal-box { scroll-padding-bottom: 7rem; }
</style>

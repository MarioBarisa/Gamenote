<template>
  <dialog ref="dialog" class="modal" :closedby="busy ? 'none' : 'any'" :aria-label="label" @close="$emit('close')" @cancel="preventBusyClose" @click.capture="preventBusyBackdrop" @click="dismissBackdrop">
    <slot />
  </dialog>
</template>

<script setup>
import { onBeforeUnmount, onMounted, ref } from 'vue';
const props = defineProps({ label: { type: String, required: true }, busy: Boolean });
defineEmits(['close']);
const dialog = ref(null);
function preventBusyClose(event) {
  if (props.busy) event.preventDefault();
}
function preventBusyBackdrop(event) {
  if (props.busy && event.target.closest('.modal-backdrop')) {
    event.preventDefault();
    event.stopPropagation();
  }
}
function dismissBackdrop(event) {
  const modal = event.currentTarget;
  if (props.busy || !modal.open) return;
  if (event.target === modal || event.target.closest('.modal-backdrop')) modal.close();
}
onMounted(() => dialog.value.showModal());
onBeforeUnmount(() => dialog.value?.close());
</script>

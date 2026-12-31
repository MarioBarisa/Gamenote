<template>
  <div class="not-first:pt-1">
    <h2 class="font-bold mb-1">{{ $t('common.description') }}</h2>
    <p ref="descriptionText" :id="descriptionId" class="text-sm leading-relaxed whitespace-pre-line [overflow-wrap:anywhere] text-base-content/85" :class="{ 'line-clamp-4': !expanded }">{{ text || $t('common.noDescription') }}</p>
    <button v-if="overflow || expanded" type="button" class="btn btn-link btn-sm px-0 text-base-content" :aria-controls="descriptionId" :aria-expanded="expanded" @click="expanded = !expanded">
      {{ expanded ? $t('gameDetails.showLess') : $t('gameDetails.showMore') }}
      <svg aria-hidden="true" class="size-4" :class="{ 'rotate-180': expanded }" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="m6 9 6 6 6-6"/></svg>
    </button>
  </div>
</template>

<script setup>
import { onMounted, onBeforeUnmount, ref, useId } from 'vue';

defineProps({ text: String });
const descriptionId = useId() + '-description';
const descriptionText = ref(null);
const expanded = ref(false);
const overflow = ref(false);
let observer;
onMounted(() => {
  const element = descriptionText.value;
  observer = new ResizeObserver(() => {
    if (!expanded.value && element.clientHeight) overflow.value = element.scrollHeight > element.clientHeight + 1;
  });
  observer.observe(element);
});
onBeforeUnmount(() => observer?.disconnect());
</script>

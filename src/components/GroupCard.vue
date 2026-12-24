<template>
  <button ref="card" type="button" class="group-card card w-full min-w-0 bg-base-200 shadow-xl cursor-pointer overflow-hidden text-left focus-visible:outline-2 focus-visible:outline-primary" @click="$emit('open')">
    <span class="sr-only">{{ $t('groupCard.openGroup', ['']) }}</span>
    <span v-if="images.length" class="relative isolate flex w-full h-[148px] items-center justify-center px-6 overflow-hidden" aria-hidden="true">
      <span class="absolute inset-0 flex blur-xl scale-125 opacity-70">
        <span v-for="(image, index) in images" :key="index" class="flex-1 bg-cover bg-center" :style="{ backgroundImage: 'url(' + JSON.stringify(image) + ')' }"></span>
      </span>
      <span class="absolute inset-0 bg-linear-to-b from-transparent from-38% to-base-200"></span>
      <img v-for="(image, index) in images" :key="index" :src="image" alt="" loading="lazy"
        class="group-poster" :style="{ '--offset': index - (images.length - 1) / 2, '--layer': images.length - index }" />
    </span>
    <span v-else-if="previewLoading" class="skeleton h-[148px] w-full rounded-none" aria-hidden="true"></span>
    <span class="card-body w-full gap-1.5 px-3.5 py-2.5">
      <span class="flex items-center gap-2.5">
        <span class="flex-1 min-w-0 line-clamp-2 wrap-anywhere font-bold text-lg">{{ group.name }}</span>
        <span v-if="group.rating != null" class="flex items-center gap-1 font-semibold">
          <span class="mask mask-star-2 size-4 bg-orange-400" aria-hidden="true"></span>{{ group.rating }}/5
        </span>
      </span>
      <span class="flex flex-wrap items-center gap-2.5">
        <span v-if="group.type" class="badge badge-sm badge-outline rounded-full">{{ group.type }}</span>
        <span class="flex items-center gap-1 text-[13px] opacity-75">
          <svg class="size-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" aria-hidden="true">
            <rect x="3" y="9" width="18" height="12" rx="2"/><path d="M5 6h14M8 3h8"/>
          </svg>
          {{ groupGameCount(gameCount) }}
        </span>
      </span>
    </span>
  </button>
</template>
<script setup>
import { groupGameCount } from '../services/groupPresentation.js';
import { computed, onMounted, onUnmounted, ref } from 'vue';
const props = defineProps({ group: { type: Object, required: true }, loadImages: Function });
defineEmits(['open']);
const card = ref(null);
const previewImages = ref([]);
const gameCount = computed(() => props.group.gameCount ?? props.group.game_count ?? 0);
const images = computed(() => (props.group.gameImages || previewImages.value).slice(0, 4));
const previewLoading = ref(!!props.loadImages && gameCount.value > 0);
let observer;
let controller;
async function loadPreview() {
  controller = new AbortController();
  try {
    previewImages.value = await props.loadImages(props.group, controller.signal);
  } catch {
    previewImages.value = [];
  } finally {
    previewLoading.value = false;
  }
}
onMounted(() => {
  if (!previewLoading.value) return;
  observer = new IntersectionObserver(entries => {
    if (!entries[0].isIntersecting) return;
    observer.disconnect();
    loadPreview();
  }, { rootMargin: '160px' });
  observer.observe(card.value);
});
onUnmounted(() => { observer?.disconnect(); controller?.abort(); });
</script>

<style scoped>
.group-poster {
  --layer: 1;
  --offset: 0;
  position: relative;
  z-index: var(--layer);
  width: 78px;
  min-width: 0;
  aspect-ratio: 3 / 4;
  margin-inline: -7px;
  border-radius: 8px;
  object-fit: contain;
  background: #19191c;
  outline: 1px solid #ffffff59;
  outline-offset: -1px;
  box-shadow: 0 5px 10px #00000047, 0 1px 3px #0000003d;
  transform: translateY(calc(var(--offset) * var(--offset) * 4px)) rotate(calc(var(--offset) * 9deg));
}
@media (min-width: 768px) and (hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference) {
  .group-poster { transition: transform 220ms ease-out, translate 220ms ease-out, scale 220ms ease-out; }
  .group-card:is(:hover, :focus-visible) .group-poster {
    translate: calc(var(--offset) * 9px) -4px;
  }
  .group-card .group-poster:hover {
    z-index: 5;
    scale: 1.12;
    transform: translateY(-4px) rotate(0deg);
  }
}
</style>

<template>
  <div role="tablist" class="tabs tabs-lift flex-nowrap [&>.tab]:px-2 max-sm:[&>.tab]:flex-1 max-sm:[&>.tab]:px-1"
    :class="wide ? 'lg:tabs-lg lg:[&>.tab]:px-4 lg:[&>.tab>svg]:size-5' : '@container/tabs w-full'" @keydown="handleTabKeys">
    <button v-for="tab in tabs" :key="tab.key" type="button" role="tab" class="tab gap-1.5 flex-nowrap"
      :id="fieldId + '-tab-' + tab.key" :aria-controls="fieldId + '-panel-' + tab.key"
      :aria-label="$t(tab.label)" :title="$t(tab.label)" :aria-selected="active === tab.key"
      :class="[
        active === tab.key ? 'tab-active [--tab-bg:var(--color-base-300)]!' : 'text-base-content/80 hover:text-base-content',
        !wide && 'md:@max-[43rem]/tabs:flex-auto md:@max-[43rem]/tabs:flex-col md:@max-[43rem]/tabs:min-h-14 md:@max-[43rem]/tabs:gap-1 md:@max-[43rem]/tabs:px-1!',
      ]"
      :tabindex="active === tab.key ? 0 : -1" @click="active = tab.key">
      <svg v-if="tab.key === 'info'" xmlns="http://www.w3.org/2000/svg" class="w-6 h-6 sm:w-4 sm:h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M11.25 11.25l.041-.02a.75.75 0 0 1 1.063.852l-.708 2.836a.75.75 0 0 0 1.063.853l.041-.021M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Zm-9-3.75h.008v.008H12V8.25Z" /></svg>
      <svg v-else-if="tab.key === 'screens'" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor" class="w-6 h-6 sm:w-4 sm:h-4"><path stroke-linecap="round" stroke-linejoin="round" d="m2.25 15.75 5.159-5.159a2.25 2.25 0 0 1 3.182 0l5.159 5.159m-1.5-1.5 1.409-1.409a2.25 2.25 0 0 1 3.182 0l2.909 2.909m-18 3.75h16.5a1.5 1.5 0 0 0 1.5-1.5V6a1.5 1.5 0 0 0-1.5-1.5H3.75A1.5 1.5 0 0 0 2.25 6v12a1.5 1.5 0 0 0 1.5 1.5Zm10.5-11.25h.008v.008h-.008V8.25Zm.375 0a.375.375 0 1 1-.75 0 .375.375 0 0 1 .75 0Z" /></svg>
      <svg v-else-if="tab.key === 'additional'" aria-hidden="true" class="size-6 sm:size-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.6"><path stroke-linecap="round" stroke-linejoin="round" d="M5 4h14v16H5zM9 8h6m-6 4h6m-6 4h3"/></svg>
      <svg v-else-if="tab.key === 'series'" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor" class="w-6 h-6 sm:w-4 sm:h-4"><path stroke-linecap="round" stroke-linejoin="round" d="M8.25 6.75h12M8.25 12h12m-12 5.25h12M3.75 6.75h.007v.008H3.75V6.75Zm.375 0a.375.375 0 1 1-.75 0 .375.375 0 0 1 .75 0ZM3.75 12h.007v.008H3.75V12Zm.375 0a.375.375 0 1 1-.75 0 .375.375 0 0 1 .75 0Zm-.375 5.25h.007v.008H3.75v-.008Zm.375 0a.375.375 0 1 1-.75 0 .375.375 0 0 1 .75 0Z" /></svg>
      <svg v-else-if="tab.key === 'similar'" aria-hidden="true" class="size-6 sm:size-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.6"><path stroke-linecap="round" stroke-linejoin="round" d="M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM17 13v8m-4-4h8"/></svg>
      <span class="hidden md:inline font-bold text-xs" :class="wide ? 'lg:text-base' : 'whitespace-normal leading-tight text-balance md:@max-[32rem]/tabs:min-h-8 @min-[48rem]/tabs:text-sm'">{{ $t(tab.label) }}</span>
    </button>
  </div>
</template>

<script setup>
import { computed } from 'vue';
import { handleTabKeys } from '../services/tabNavigation.js';

const props = defineProps({ fieldId: String, screens: Boolean, additional: Boolean, series: Boolean, similar: Boolean, wide: Boolean });
const active = defineModel({ type: String, required: true });
const tabs = computed(() => [
  { key: 'info', label: 'common.information' },
  { key: 'screens', label: 'common.gameImages' },
  { key: 'additional', label: 'catalog.additional' },
  { key: 'series', label: 'common.gameSeries' },
  { key: 'similar', label: 'catalog.similar' },
].filter(tab => tab.key === 'info' || props[tab.key]));
</script>

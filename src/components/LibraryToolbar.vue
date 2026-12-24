<template>
        <div :class="{ 'compact-sort': compactSort }" class="library-toolbar flex flex-col md:flex-row justify-between items-start md:items-center gap-4 w-full bg-base-200 p-4 rounded-box shadow-sm">
          
          <div class="flex items-center gap-3 w-full md:w-auto" :class="$slots.controls ? 'flex-wrap md:flex-1 min-w-0' : 'flex-col sm:flex-row sm:flex-wrap min-w-0'">
            <div class="relative w-full sm:w-60" :class="{ 'xl:w-80': $slots.controls }">
              <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5 absolute pointer-events-none z-10 left-3 top-1/2 transform -translate-y-1/2 text-base-content/50" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
              <input 
                type="text" ref="search" aria-keyshortcuts="/" @keydown.esc.prevent="clear"
                :value="modelValue" @input="$emit('update:modelValue', $event.target.value)" 
                :placeholder="placeholder || $t('libraryToolbar.searchYourLibrary')" :aria-label="$t('common.searchGamesLabel')"
                class="input input-bordered input-sm sm:input-md w-full pl-10 pr-9"
              />
              <button v-if="modelValue" type="button" class="btn btn-ghost btn-circle btn-sm absolute z-10 right-1 top-1/2 -translate-y-1/2" :aria-label="$t('common.clearSearch')" @click="clear">✕</button>
            </div>
            
            <select class="select select-bordered sm:hidden" :class="$slots.controls ? 'flex-1 min-w-0 w-auto' : 'w-full'" :aria-label="$t('libraryToolbar.sortGames')"
              :value="sortValue" @change="selectSort($event.target.value)">
              <option v-for="(label, value) in sorts" :key="value" :value="value">{{ $t(compactSort ? shortSorts[value] : label) }}</option>
            </select>
            <details ref="sortDropdown" class="dropdown dropdown-bottom sm:dropdown-end hidden sm:block w-full sm:w-auto">
              <summary class="btn btn-outline btn-sm sm:btn-md w-full sm:w-auto">
                <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4 sm:h-5 sm:w-5 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 4h13M3 8h9m-9 4h6m4 0l4-4m0 0l4 4m-4-4v12" />
                </svg>
                <span>{{ $t('libraryToolbar.sort') }}</span>
                <span class="max-w-36 truncate text-xs opacity-70">{{ $t(sorts[sortValue]) }}</span>
              </summary>
              <ul class="dropdown-content z-[1] menu p-2 shadow bg-base-100 rounded-box w-52 mt-1" >
                <li v-for="(label, value) in sorts" :key="value">
                  <button type="button" :aria-pressed="sortValue === value" @click="selectSort(value)">
                    {{ $t(label) }} <span v-if="sortValue === value" aria-hidden="true">✓</span>
                  </button>
                </li>
              </ul>
            </details>
            <slot name="controls" />
          </div>

          <slot />
        </div>
</template>
<script setup>
import { onMounted, onUnmounted, ref } from 'vue';
import { useDropdown } from '../composables/useDropdown.js';
defineProps({ compactSort: Boolean, modelValue: { type: String, default: '' }, sortValue: { type: String, default: 'title:asc' }, placeholder: { type: String, default: '' } });
const emit = defineEmits(['update:modelValue', 'sort']);
const { dropdown: sortDropdown, close: closeSort } = useDropdown();
const sorts = {
  'title:asc': 'libraryToolbar.nameAZ',
  'title:desc': 'libraryToolbar.nameZA',
  'rating:desc': 'libraryToolbar.ratingHighest',
  'rating:asc': 'libraryToolbar.ratingLowest',
  'play_time:desc': 'libraryToolbar.playtimeMost',
  'created_at:desc': 'libraryToolbar.recentlyAdded'
};
const shortSorts = {
  'title:asc': 'libraryToolbar.shortNameAZ',
  'title:desc': 'libraryToolbar.shortNameZA',
  'rating:desc': 'libraryToolbar.shortRatingDesc',
  'rating:asc': 'libraryToolbar.shortRatingAsc',
  'play_time:desc': 'libraryToolbar.shortHours',
  'created_at:desc': 'libraryToolbar.shortNewest'
};
const search = ref(null);
function clear() {
  emit('update:modelValue', '');
  search.value.focus();
}
function shortcut(event) {
  if (event.key !== '/' || event.isComposing || event.altKey || event.metaKey || event.ctrlKey || event.defaultPrevented) return;
  if (event.target.isContentEditable || event.target.closest('input, textarea, select, dialog') || document.querySelector('dialog[open]')) return;
  if (!search.value?.getClientRects().length) return;
  event.preventDefault();
  search.value.focus();
}
onMounted(() => document.addEventListener('keydown', shortcut));
onUnmounted(() => document.removeEventListener('keydown', shortcut));
function selectSort(value) {
  emit('sort', value);
  closeSort();
  sortDropdown.value?.querySelector('summary')?.focus();
}
</script>

<style scoped>
@media (width < 40rem) {
  .compact-sort { padding-inline: clamp(0.375rem, 3vw - 0.225rem, 1rem); }
  .compact-sort > div:first-child { column-gap: 0.25rem; }
  .compact-sort :deep(select[data-status]) { flex-grow: 1.45; }
  .library-toolbar :deep(select) {
    appearance: none;
    background-image: linear-gradient(45deg, transparent 49%, var(--color-base-content) 50%), linear-gradient(135deg, var(--color-base-content) 50%, transparent 51%);
    background-position: right 0.85rem center, right 0.55rem center;
    background-size: 0.3rem 0.3rem;
    background-repeat: no-repeat;
    padding-inline: 0.375rem 1.375rem;
    font-size: clamp(0.75rem, 3.5vw, 0.875rem);
    text-overflow: ellipsis;
  }
  .compact-sort :deep(select) {
    font-size: 0.75rem;
    padding-inline: 0.25rem 1.125rem;
    background-position: right 0.65rem center, right 0.35rem center;
  }
}
</style>

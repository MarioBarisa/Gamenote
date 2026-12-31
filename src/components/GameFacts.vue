<template>
  <dl v-if="rows.length" class="game-facts text-sm">
    <div v-for="row in rows" :key="row.key" class="relative flex items-center justify-between gap-x-3 gap-y-1 py-1.5 first:pt-0 last:pb-0" :class="{ 'flex-wrap': row.items }">
      <dt class="flex items-center gap-1.5 shrink-0 text-base-content/75">
        <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" class="size-4">
          <path :d="row.path" />
        </svg>
        {{ $t(row.key) }}
      </dt>
      <dd v-if="row.items" class="flex w-max max-w-full flex-wrap justify-center rounded-box p-0.5">
        <button v-for="item in row.items" :key="item.label" type="button" :aria-label="item.label"
          class="grid h-9 place-items-center rounded-box cursor-pointer focus-visible:outline-2 focus-visible:outline-primary"
          :class="[row.items.length > 6 ? 'w-7' : 'w-9', { 'text-primary': active === item }]"
          @pointerenter="$event.pointerType === 'mouse' && (active = item)"
          @pointerleave="$event.pointerType === 'mouse' && (active = null)"
          @focus="$event.target.matches(':focus-visible') && (active = item)"
          @click="showLabel($event, item)" @blur="active = null"
          @keydown.esc="dismiss">
          <PlatformIcon v-if="item.platform" :name="item.platform" class="size-5" />
          <GenreIcon v-else :genre="item.label" class-name="size-5" :title="null" />
          <span class="sr-only">{{ item.label }}</span>
          <span v-if="active === item" aria-hidden="true" class="pointer-events-none absolute right-0 bottom-full z-10 rounded-lg bg-neutral text-neutral-content px-3 py-1.5 text-xs font-medium shadow-md max-w-full wrap-anywhere">{{ item.label }}</span>
        </button>
      </dd>
      <dd v-else class="min-w-0 text-right font-semibold wrap-anywhere">{{ row.text }}</dd>
    </div>
  </dl>
</template>

<script setup>
import { computed, shallowRef } from 'vue';
import PlatformIcon, { groupPlatforms } from './PlatformIcon.vue';
import GenreIcon from './GenreIcon.vue';

const props = defineProps({ platforms: Array, genres: String, publisher: String, released: String });
const active = shallowRef(null);

function showLabel(event, item) {
  const close = event.pointerType === 'touch' && active.value === item;
  event.currentTarget.focus({ preventScroll: true });
  active.value = close ? null : item;
}

function dismiss(event) {
  if (!active.value) return;
  event.preventDefault();
  event.stopPropagation();
  active.value = null;
}

const rows = computed(() => {
  const genres = new Set((props.genres || '').split(',').map(name => name.trim()).filter(name => name && name !== 'N/A'));
  return [
    { key: 'common.platforms', path: 'M8.25 3v1.5M4.5 8.25H3m18 0h-1.5M4.5 12H3m18 0h-1.5m-15 3.75H3m18 0h-1.5M8.25 19.5V21M12 3v1.5m0 15V21m3.75-18v1.5m0 15V21m-9-1.5h10.5a2.25 2.25 0 0 0 2.25-2.25V6.75a2.25 2.25 0 0 0-2.25-2.25H6.75A2.25 2.25 0 0 0 4.5 6.75v10.5a2.25 2.25 0 0 0 2.25 2.25Zm.75-12h9v9h-9v-9Z', items: groupPlatforms(props.platforms || []) },
    { key: 'common.genre', path: 'M9.568 3H5.25A2.25 2.25 0 0 0 3 5.25v4.318c0 .597.237 1.17.659 1.591l9.581 9.581c.699.699 1.78.872 2.607.33a18.095 18.095 0 0 0 5.223-5.223c.542-.827.369-1.908-.33-2.607L11.16 3.66A2.25 2.25 0 0 0 9.568 3Z', items: [...genres].map(label => ({ label })) },
    { key: 'common.publisherLabel', path: 'M3.75 21h16.5M4.5 3h15M5.25 3v18m13.5-18v18M9 6.75h1.5m-1.5 3h1.5m-1.5 3h1.5m3-6H15m-1.5 3H15m-1.5 3H15M9 21v-3.375c0-.621.504-1.125 1.125-1.125h1.5c.621 0 1.125.504 1.125 1.125V21', text: props.publisher },
    { key: 'common.releaseDate', path: 'M6.75 3v2.25M17.25 3v2.25M3 18.75V7.5a2.25 2.25 0 0 1 2.25-2.25h13.5A2.25 2.25 0 0 1 21 7.5v11.25m-18 0A2.25 2.25 0 0 0 5.25 21h13.5A2.25 2.25 0 0 0 21 18.75m-18 0v-7.5A2.25 2.25 0 0 1 5.25 9h13.5A2.25 2.25 0 0 1 21 11.25v7.5', text: props.released },
  ].filter(row => row.items ? row.items.length : row.text && row.text !== 'N/A');
});
</script>

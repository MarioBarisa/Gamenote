<template>
  <select v-if="mobileSelect" class="select flex-1 min-w-0 w-auto sm:hidden" :class="GAME_STATUS_SELECT_CLASS[modelValue]" :data-status="modelValue" :aria-label="$t('libraryStatusFilters.statusFilters')"
    :value="modelValue" @change="$emit('update:modelValue', $event.target.value)">
    <option v-for="option in options" class="bg-base-100 text-base-content" :key="option.key" :value="option.key">{{ option.label }}{{ counts ? ' ' + (counts[option.key] || 0) : '' }}</option>
  </select>
  <div v-else ref="strip" class="w-full overflow-x-auto pb-2" :class="{ fade: more, before }" @scroll="measure" role="group" :aria-label="$t('libraryStatusFilters.statusFilters')">
    <div class="flex flex-nowrap items-center gap-2 min-w-max">
      <template v-for="option in options" :key="option.key">
        <span v-if="option.key === 'rated-5'" class="h-5 w-px bg-base-content/30 mx-1" aria-hidden="true"></span>
        <button type="button" class="btn btn-sm" :data-filter="option.key" :class="buttonClass(option.key)"
          :aria-pressed="modelValue === option.key" @click="$emit('update:modelValue', modelValue === option.key ? 'all' : option.key)">
          <svg v-if="option.key.startsWith('rated-')" class="size-4" viewBox="0 0 24 24" aria-hidden="true"
            :fill="option.key === 'rated-5' ? 'currentColor' : 'none'" stroke="currentColor" stroke-width="2" stroke-linejoin="round">
            <path d="m12 2 3 6.5 7 1-5 5 1.2 7L12 18l-6.2 3.5 1.2-7-5-5 7-1z" />
          </svg>
          {{ option.label }}
          <span v-if="counts" class="text-xs tabular-nums" aria-hidden="true">{{ counts[option.key] || 0 }}</span>
        </button>
      </template>
    </div>
  </div>
</template>
<script setup>
import { t } from '../i18n/index.js';
import { computed, onMounted, onUnmounted, ref, watch } from 'vue';
import { GAME_STATUS_MAP, GAME_STATUS_SELECT_CLASS } from '../constants/gameStatus.js';
const props = defineProps({ modelValue: { type: String, default: 'all' }, counts: Object, ratings: Boolean, mobileSelect: Boolean });
defineEmits(['update:modelValue']);
const options = computed(() => {
  const result = [{ key: 'all', label: t('common.all') }];
  for (const key of ['playing', 'completed', 'paused', 'backlog', 'dropped', 'wishlist']) result.push(GAME_STATUS_MAP[key]);
  if (props.ratings) result.push({ key: 'rated-5', label: '5/5' }, { key: 'rated-4', label: '4/5+' });
  return result;
});
function buttonClass(key) {
  const colors = { all: 'btn-info', playing: 'btn-primary', completed: 'btn-success', paused: 'btn-warning', dropped: 'btn-error', wishlist: 'btn-accent', 'rated-4': 'btn-secondary' };
  const active = props.modelValue === key;
  if (key === 'backlog') return active ? 'bg-base-content text-base-100' : 'btn-outline border-base-content/70 text-base-content';
  return [colors[key], active ? 'btn-active shadow' : 'btn-outline bg-base-100 shadow-sm'];
}
const strip = ref(null);
const more = ref(false);
const before = ref(false);
let observer;
function measure() {
  const el = strip.value;
  before.value = el.scrollLeft > 2;
  more.value = el.scrollWidth - el.clientWidth - el.scrollLeft > 2;
}
function reveal() {
  const el = strip.value;
  if (!el) return;
  const active = el.querySelector('[aria-pressed=true]');
  if (active) {
    const rect = active.getBoundingClientRect();
    const box = el.getBoundingClientRect();
    if (rect.left < box.left + 20 || rect.right > box.right - 20) el.scrollLeft += rect.left - box.left - 24;
  }
  measure();
}
watch(() => props.modelValue, reveal, { flush: 'post' });
onMounted(() => {
  if (!strip.value) return;
  observer = new ResizeObserver(reveal);
  observer.observe(strip.value);
  observer.observe(strip.value.firstElementChild);
});
onUnmounted(() => observer?.disconnect());
</script>
<style scoped>
select[data-status="playing"] {
  color: color-mix(in oklab, var(--color-primary) 80%, var(--color-base-content));
}
[data-filter="rated-5"] {
  color: #281900;
  background: #facc15;
  border-color: #facc15;
}
[data-filter="rated-5"][aria-pressed="false"]:not(:hover) {
  color: var(--color-base-content);
  background: var(--color-base-100);
  border-color: color-mix(in oklab, #facc15 70%, var(--color-base-content));
}
[data-filter="rated-5"][aria-pressed="false"]:not(:hover) svg { color: color-mix(in oklab, #facc15 72%, var(--color-base-content)); }
.fade { mask-image: linear-gradient(to left, transparent, black 1.5rem); }
.before { mask-image: linear-gradient(to right, transparent, black 1.5rem); }
.before.fade { mask-image: linear-gradient(to right, transparent, black 1.5rem, black calc(100% - 1.5rem), transparent); }
[aria-pressed="false"]:not([data-filter="rated-5"]):not(:hover) {
  --ink: var(--btn-color, var(--color-base-content));
  color: light-dark(
    color-mix(in oklab, var(--ink) 54%, var(--color-base-content)),
    color-mix(in oklab, var(--ink) var(--filter-ink, 84%), var(--color-base-content))
  );
  border-color: color-mix(in oklab, currentColor 82%, var(--color-base-100));
}
</style>

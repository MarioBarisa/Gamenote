<template>
  <span class="tabular-nums">
    <span aria-hidden="true" class="select-none">
      <template v-for="(character, index) in formatted" :key="index">
        <span v-if="/[0-9]/.test(character)" class="wheel">
          <span class="strip" :style="{ animationDelay: index * 54 + 'ms' }">
            <span v-for="offset in [4, 3, 2, 1, 0]" :key="offset">{{ (Number(character) + 10 - offset) % 10 }}</span>
          </span>
        </span>
        <template v-else>{{ character }}</template>
      </template>
    </span>
    <span class="sr-only">{{ formatted }}</span>
  </span>
</template>

<script setup>
import { computed } from 'vue';
import { formatLocale } from '../i18n/index.js';

const props = defineProps({ value: { type: Number, required: true } });
const formatted = computed(() => new Intl.NumberFormat(formatLocale.value).format(props.value));
</script>

<style scoped>
.wheel {
  display: inline-block;
  vertical-align: bottom;
  height: 1em;
  overflow: hidden;
  line-height: 1;
}
.strip, .strip span { display: block; }
.strip { transform: translateY(-80%); }
@media (prefers-reduced-motion: no-preference) {
  .strip { animation: roll .82s cubic-bezier(.15,.72,.24,1) backwards; }
}
@keyframes roll {
  from { transform: translateY(0); }
  82% { transform: translateY(-81%); }
}
</style>

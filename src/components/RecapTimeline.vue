<template>
  <figure class="rounded-box bg-base-200 p-3 sm:p-5">
    <figcaption class="flex flex-wrap items-center justify-between gap-2 text-sm font-semibold">
      {{ $t('recap.timeline') }}
      <span class="flex flex-wrap gap-3 text-xs font-medium">
        <span class="flex items-center gap-1.5"><i class="size-2.5 rounded-sm bg-primary" aria-hidden="true"></i>{{ $t('recap.started') }}</span>
        <span class="flex items-center gap-1.5"><i class="size-2.5 rounded-sm bg-base-content" aria-hidden="true"></i>{{ $t('recap.finished') }}</span>
      </span>
    </figcaption>
    <div class="mt-4 text-xs text-base-content/75" aria-hidden="true">{{ $t('recap.entriesAxis') }}</div>
    <div class="recap-chart mt-3" aria-hidden="true">
      <div class="recap-chart-grid">
        <div v-for="tick in ticks" :key="tick" class="recap-chart-line"><span>{{ number(tick) }}</span></div>
      </div>
      <div class="recap-chart-months">
        <div v-for="(record, i) in months" :key="record.month" :style="{ '--month-index': i }">
          <div class="recap-bars" :class="{ 'recap-active-month': record.month === topMonth }">
            <div class="bg-primary" :style="{ height: `${record.started / axisMax * 100}%` }"></div>
            <div class="bg-base-content" :style="{ height: `${record.finished / axisMax * 100}%` }"></div>
          </div>
          <div class="recap-month-label" :class="{ 'font-black': record.month === topMonth }">
            <span class="block tabular-nums text-base-content/80">{{ number(record.month) }}</span>
            {{ month(record.month, 'short') }}
          </div>
        </div>
      </div>
    </div>
    <details class="mt-3">
      <summary class="link link-hover w-fit text-sm">{{ $t('recap.monthlyTotals') }}</summary>
      <table class="table table-xs mt-2">
        <thead><tr><th scope="col">{{ $t('recap.monthAxis') }}</th><th scope="col">{{ $t('recap.started') }}</th><th scope="col">{{ $t('recap.finished') }}</th></tr></thead>
        <tbody>
          <tr v-for="record in months" :key="record.month">
            <th scope="row" class="capitalize">{{ month(record.month, 'long') }}</th>
            <td>{{ number(record.started) }}</td><td>{{ number(record.finished) }}</td>
          </tr>
        </tbody>
      </table>
    </details>
  </figure>
</template>

<script setup>
import { computed } from 'vue';
import { formatLocale } from '../i18n/index.js';

const props = defineProps({
  months: { type: Array, required: true },
  topMonth: { type: Number, required: true },
  year: { type: Number, required: true },
});
const step = computed(() => Math.max(1, Math.ceil(Math.max(...props.months.flatMap(record => [record.started, record.finished])) / 3)));
const axisMax = computed(() => step.value * 3);
const ticks = computed(() => [axisMax.value, step.value * 2, step.value, 0]);
const formatter = computed(() => new Intl.NumberFormat(formatLocale.value));
const shortMonth = computed(() => new Intl.DateTimeFormat(formatLocale.value, { month: 'short', timeZone: 'UTC' }));
const longMonth = computed(() => new Intl.DateTimeFormat(formatLocale.value, { month: 'long', timeZone: 'UTC' }));

function number(value) {
  return formatter.value.format(value);
}

function month(value, length) {
  const formatter = length === 'short' ? shortMonth.value : longMonth.value;
  return formatter.format(new Date(Date.UTC(props.year, value - 1, 1))).replace('.', '');
}
</script>

<style scoped>
.recap-chart { --plot-height: clamp(6.5rem, 19vh, 12rem); position: relative; }
.recap-chart-grid { position: absolute; inset: 0 0 auto; height: var(--plot-height); display: flex; flex-direction: column; justify-content: space-between; }
.recap-chart-line { display: flex; align-items: center; gap: .25rem; height: 0; font-size: .65rem; }
.recap-chart-line span { width: 2rem; text-align: end; }
.recap-chart-line::after { content: ''; flex: 1; border-top: 1px solid color-mix(in oklab, var(--color-base-content) 19%, transparent); }
.recap-chart-months { --month-index: 0; position: relative; margin-inline-start: 2.25rem; display: grid; grid-template-columns: repeat(12, minmax(0, 1fr)); }
.recap-month-label { text-align: center; font-size: clamp(.52rem, 1.7vw, .75rem); margin-block-start: .35rem; }
.recap-bars { height: var(--plot-height); display: flex; justify-content: center; align-items: end; gap: min(.2rem, 12%); }
.recap-active-month { background: color-mix(in oklab, var(--color-base-content) 7%, transparent); }
.recap-bars div { width: min(36%, .85rem); border-radius: .2rem .2rem 0 0; transform-origin: bottom; animation: recap-bar .66s cubic-bezier(.23,.85,.32,1.09) both; animation-delay: calc(var(--month-index) * 34ms); }
.recap-bars div + div { animation-delay: calc(var(--month-index) * 34ms + 78ms); }
@keyframes recap-bar { from { transform: scaleY(0); } }
@media (prefers-reduced-motion: reduce) { .recap-bars div { animation: none; } }
@media (forced-colors: active) {
  .recap-bars div { forced-color-adjust: none; background: Highlight; }
  .recap-bars div:last-child { background: CanvasText; }
}
</style>

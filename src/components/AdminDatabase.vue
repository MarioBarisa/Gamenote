<template>
  <div class="grid lg:grid-cols-3 gap-4">
    <AdminHealth :data="data" />
    <section class="card bg-base-200 border border-base-content/5 lg:col-span-2">
      <div class="card-body gap-4">
        <h2 class="text-lg font-bold">{{ $t('admin.resources') }}</h2>
        <dl class="grid sm:grid-cols-3 gap-4">
          <div v-for="item in resources" :key="item.title" class="rounded-box bg-base-100 p-4">
            <dt class="text-sm">{{ item.title }}</dt>
            <dd class="text-xl sm:text-2xl font-bold mt-2 tabular-nums">{{ item.value }}</dd>
            <dd class="text-xs text-base-content/75 mt-1">{{ item.note }}</dd>
          </div>
        </dl>
        <dl class="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div v-for="key in ['cache', 'commits', 'rollbacks', 'deadlocks']" :key="key">
            <dt class="text-sm text-base-content/75">{{ $t(`admin.${key}`) }}</dt>
            <dd class="text-xl font-semibold tabular-nums">{{ key === 'cache' ? cache : number(data.stats[key]) }}</dd>
          </div>
        </dl>
        <p class="text-sm text-base-content/75">{{ $t('admin.statsSince', [dateTime(data.stats.reset)]) }}</p>
        <p class="text-sm text-base-content/75">{{ $t('admin.resourceNote') }}</p>
      </div>
    </section>
  </div>
  <section class="card bg-base-200 border border-base-content/5">
    <div class="card-body gap-3">
      <div class="flex flex-wrap gap-3 justify-between items-center">
        <h2 class="text-lg font-bold">{{ $t('admin.tables') }}</h2>
        <input v-model="search" type="search" class="input w-full sm:max-w-xs"
          :aria-label="$t('admin.tableSearch')" :placeholder="$t('admin.tableSearch')" />
      </div>
      <p class="text-sm text-base-content/75">{{ $t('admin.rowNote') }}</p>
      <div v-if="tables.length" class="overflow-auto max-h-96" tabindex="0" role="region" :aria-label="$t('admin.tables')">
        <table class="table table-sm table-pin-rows whitespace-nowrap tabular-nums">
          <thead><tr>
            <th scope="col" class="sticky left-0 bg-base-100">{{ $t('admin.table') }}</th>
            <th scope="col" class="text-right">{{ $t('admin.rows') }}</th>
            <th scope="col" class="text-right">{{ $t('admin.indexes') }}</th>
            <th scope="col" class="text-right">{{ $t('admin.total') }}</th>
          </tr></thead>
          <tbody>
            <tr v-for="row in tables" :key="row.name">
              <th scope="row" class="font-medium sticky left-0 bg-base-200 whitespace-normal [overflow-wrap:anywhere] max-w-36 sm:max-w-none">{{ row.name }}</th>
              <td class="text-right">≈ {{ number(row.estimate) }}</td>
              <td class="text-right">{{ bytes(row.indexes) }}</td>
              <td class="text-right font-semibold">
                <progress v-if="largest" aria-hidden="true" class="progress progress-primary w-28 mr-3 hidden sm:inline-block"
                  :value="row.bytes" :max="largest"></progress>{{ bytes(row.bytes) }}
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      <p v-else role="status">{{ $t('ux.noResults') }}</p>
    </div>
  </section>
  <section class="card bg-base-200 border border-base-content/5">
    <div class="card-body gap-3">
      <h2 class="text-lg font-bold">{{ $t('admin.slow') }}</h2>
      <p class="text-sm text-base-content/75">{{ $t('admin.slowNote') }}</p>
      <div v-if="data.slow?.length" class="overflow-auto" tabindex="0" role="region" :aria-label="$t('admin.slow')">
        <table class="table table-sm tabular-nums whitespace-nowrap">
          <thead><tr>
            <th scope="col">{{ $t('admin.query') }}</th>
            <th scope="col">{{ $t('admin.calls') }}</th>
            <th scope="col">{{ $t('admin.mean') }}</th>
            <th scope="col">{{ $t('admin.peak') }}</th>
          </tr></thead>
          <tbody>
            <tr v-for="(q, index) in data.slow" :key="index">
              <th scope="row" class="font-mono font-normal">{{ q.id }}</th>
              <td>{{ number(q.calls) }}</td>
              <td>{{ number(q.mean, 2) }} ms</td>
              <td>{{ number(q.peak, 2) }} ms</td>
            </tr>
          </tbody>
        </table>
      </div>
      <p v-else>{{ $t(data.slow ? 'admin.noSlow' : 'admin.noStats') }}</p>
    </div>
  </section>
  <p class="text-sm text-base-content/75">{{ $t('admin.noHistory') }}</p>
</template>

<script setup>
import { computed, ref } from 'vue';
import { t } from '../i18n/index.js';
import { bytes, dateTime, number } from '../services/adminMetrics.js';
import AdminHealth from './AdminHealth.vue';

const props = defineProps({ data: { type: Object, required: true } });
const search = ref('');
const tables = computed(() => props.data.tables.filter(row => row.name.toLowerCase().includes(search.value.trim().toLowerCase())));
const largest = computed(() => props.data.tables[0]?.bytes);
const percent = n => Number.isFinite(n) ? number(n, 1) + '%' : '—';
const cache = computed(() => {
  const { hits, reads } = props.data.stats;
  return percent(100 * hits / (hits + reads));
});
const resources = computed(() => {
  const { cpu, resources: sample } = props.data;
  const ram = sample?.memory;
  return [
    { title: t('admin.cpu'), value: percent(cpu), note: t(!sample?.cpu ? 'admin.noSample' : cpu === null ? 'admin.waitCpu' : 'admin.cpuNote') },
    { title: t('admin.memory'), value: ram ? percent(100 * ram.used / ram.total) : '—',
      note: ram ? bytes(ram.used) + ' / ' + bytes(ram.total) : t('admin.noSample') },
    { title: t('admin.load'), value: number(sample?.load, 2), note: t(sample?.load == null ? 'admin.noSample' : 'admin.loadNote') },
  ];
});
</script>

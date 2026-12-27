<template>
  <section class="card bg-base-200 border border-base-content/5">
    <div class="card-body gap-4 justify-between">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <h2 class="text-lg font-bold">{{ $t('admin.health') }}</h2>
        <span class="badge badge-sm" :class="warning ? 'badge-warning' : 'badge-success'">
          {{ $t(warning ? 'admin.attention' : 'admin.responding') }}
        </span>
      </div>
      <div>
        <div class="flex flex-wrap items-center justify-between gap-1">
          <span>{{ $t('admin.dbSize') }}</span>
          <strong class="tabular-nums">{{ bytes(data.databaseBytes) }} / {{ bytes(data.limitBytes) }}</strong>
        </div>
        <progress v-if="data.limitBytes" class="progress w-full" :class="spaceWarning ? 'progress-warning' : 'progress-primary'"
          :aria-label="$t('admin.dbSize')" :value="data.databaseBytes" :max="data.limitBytes"></progress>
        <p v-if="data.limitBytes" class="text-xs text-base-content/75">
          {{ $t('admin.remaining', [bytes(Math.max(0, data.limitBytes - data.databaseBytes))]) }}
        </p>
      </div>
      <div>
        <div class="flex flex-wrap items-center justify-between gap-1">
          <span>{{ $t('admin.connections') }}</span>
          <strong class="tabular-nums">{{ number(data.connections) }} / {{ number(data.maxConnections) }}</strong>
        </div>
        <progress class="progress w-full" :class="connectionWarning ? 'progress-warning' : 'progress-accent'"
          :aria-label="$t('admin.connections')" :value="data.connections" :max="data.maxConnections"></progress>
        <p class="text-xs text-base-content/75">{{ $t('admin.busy', [data.busy, data.waiting, data.longRunning]) }}</p>
      </div>
      <div v-if="warning" class="alert alert-warning text-sm" role="status">
        <ul class="space-y-1">
          <li v-if="spaceWarning">{{ $t('admin.spaceWarning') }}</li>
          <li v-if="connectionWarning">{{ $t('admin.connWarning') }}</li>
          <li v-if="data.waiting || data.longRunning">{{ $t('admin.waitWarning') }}</li>
        </ul>
      </div>
      <dl class="border-t border-base-content/10 pt-3 grid grid-cols-2 gap-3">
        <div v-for="name in ['auth', 'rpc']" :key="name">
          <dt class="text-xs text-base-content/75">{{ $t(`admin.${name}`) }}</dt>
          <dd class="text-xl tabular-nums font-bold">{{ number(data.timings[name]) }} ms</dd>
        </div>
      </dl>
      <p class="text-xs text-base-content/75 grow-0!">{{ $t('admin.timingNote') }}</p>
      <slot />
    </div>
  </section>
</template>

<script setup>
import { computed } from 'vue';
import { bytes, number } from '../services/adminMetrics.js';

const props = defineProps({ data: { type: Object, required: true } });
const spaceWarning = computed(() => props.data.limitBytes && props.data.databaseBytes >= props.data.limitBytes * 0.8);
const connectionWarning = computed(() => props.data.connections >= props.data.maxConnections * 0.8);
const warning = computed(() => spaceWarning.value || connectionWarning.value || props.data.waiting || props.data.longRunning);
</script>

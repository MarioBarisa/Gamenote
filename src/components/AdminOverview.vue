<template>
  <dl class="grid grid-cols-2 lg:grid-cols-4 gap-4">
    <div v-for="item in highlights" :key="item.key" class="rounded-box bg-base-200 border border-base-content/5 p-3 sm:p-5">
      <dt class="flex items-start sm:items-center justify-between gap-1 font-medium text-sm sm:text-base min-h-10 sm:min-h-0">
        {{ $t(`admin.${item.key}`) }}
        <AchievementIcon :name="item.icon" aria-hidden="true" class="size-5 shrink-0" :class="item.color" />
      </dt>
      <dd class="text-3xl sm:text-4xl font-extrabold tabular-nums mt-1 sm:mt-3">{{ number(data[item.key]) }}</dd>
      <dd class="mt-1 text-xs sm:text-sm text-base-content/75">{{ item.hint }}</dd>
    </div>
  </dl>
  <div class="grid lg:grid-cols-3 gap-4">
    <section class="card bg-base-200 border border-base-content/5 lg:col-span-2 min-w-0">
      <div class="card-body gap-3">
        <h2 class="text-lg font-bold">{{ $t('admin.trends') }}</h2>
        <div class="flex flex-wrap gap-x-4 gap-y-1 text-xs sm:text-sm">
          <span v-for="item in metrics" :key="item.key" class="inline-flex items-center gap-1.5">
            <span class="size-2.5" :class="item.swatch" aria-hidden="true"></span>{{ $t(`admin.${item.key}`) }}
          </span>
        </div>
        <div v-if="!chartError" class="relative h-60 sm:h-72">
          <canvas ref="canvas" class="max-w-full" role="img" :aria-label="$t('admin.trends')" aria-describedby="admin-series-description"></canvas>
          <div v-if="!ready" class="absolute inset-0 skeleton motion-reduce:animate-none" role="status"><span class="sr-only">{{ $t('admin.loading') }}</span></div>
        </div>
        <p v-else role="status">{{ $t('admin.chartError') }}</p>
        <p id="admin-series-description" class="text-sm text-base-content/75">{{ $t('admin.activityNote') }}</p>
        <details :open="chartError">
          <summary class="cursor-pointer py-2 font-semibold">{{ $t('admin.showTable') }}</summary>
          <div class="overflow-auto max-h-72" tabindex="0" role="region" :aria-label="$t('admin.trends')">
            <table class="table table-sm table-pin-rows tabular-nums">
              <thead><tr>
                <th scope="col">{{ $t('admin.date') }}</th>
                <th v-for="m in metrics" :key="m.key" scope="col">{{ $t(`admin.${m.key}`) }}</th>
              </tr></thead>
              <tbody>
                <tr v-for="d in data.series" :key="d.day">
                  <th scope="row" class="whitespace-nowrap">{{ d.day }}</th>
                  <td v-for="m in metrics" :key="m.key">{{ number(d[m.key]) }}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </details>
      </div>
    </section>
    <AdminHealth :data="data">
      <RouterLink class="btn btn-sm btn-outline" to="/admin?section=database">{{ $t('admin.diagnostics') }}</RouterLink>
    </AdminHealth>
  </div>
  <section class="card bg-base-200 border border-base-content/5">
    <div class="card-body gap-4">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <h2 class="text-lg font-bold">{{ $t('admin.collections') }}</h2>
        <span>{{ $t('admin.libraryInfo', [number(data.catalog), number(data.shared)]) }}</span>
      </div>
      <div v-if="data.games" class="h-3 flex rounded-full overflow-hidden bg-base-300" aria-hidden="true">
        <span v-for="status in GAME_STATUS" :key="status.key" :class="fills[status.key]"
          :style="{ width: (data.statuses[status.key] || 0) * 100 / data.games + '%' }"></span>
      </div>
      <dl class="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-6 gap-4">
        <div v-for="status in GAME_STATUS" :key="status.key">
          <dt class="inline-flex gap-2 items-center"><span class="size-2.5 rounded-full" :class="fills[status.key]"></span>{{ status.label }}</dt>
          <dd class="text-xl font-bold tabular-nums">{{ number(data.statuses[status.key] || 0) }}</dd>
        </div>
      </dl>
      <p v-if="unclassified">{{ $t('admin.unclassified', [number(unclassified)]) }}</p>
    </div>
  </section>
</template>

<script setup>
import { computed, onMounted, onUnmounted, ref, watch } from 'vue';
import { GAME_STATUS } from '../constants/gameStatus.js';
import { t, formatLocale } from '../i18n/index.js';
import { useThemeStore } from '../stores/theme.js';
import { number } from '../services/adminMetrics.js';
import AchievementIcon from './AchievementIcon.vue';
import AdminHealth from './AdminHealth.vue';

const props = defineProps({ data: { type: Object, required: true }, days: { type: Number, required: true } });
const canvas = ref(null);
const theme = useThemeStore();
const fills = {
  backlog: 'bg-base-content/40', playing: 'bg-primary', completed: 'bg-success',
  paused: 'bg-warning', dropped: 'bg-error', wishlist: 'bg-accent',
};
const highlights = computed(() => [
  { key: 'users', icon: 'crown', color: 'text-warning', hint: t('admin.newUsers', [number(props.data.registered), props.days]) },
  { key: 'active', icon: 'lightning', color: 'text-accent', hint: t('admin.signIns', [number(props.data.signedIn), props.days]) },
  { key: 'sessions', icon: 'shield-star', color: 'text-info', hint: t('admin.sessionUsers', [number(props.data.sessionUsers)]) },
  { key: 'games', icon: 'bookmark', color: 'text-primary', hint: t('admin.groupCount', [number(props.data.groups)]) },
]);
const unclassified = computed(() => props.data.games - GAME_STATUS.reduce((sum, s) => sum + (props.data.statuses[s.key] || 0), 0));
const metrics = [
  { key: 'registrations', color: 'primary', swatch: 'bg-primary rounded-xs' },
  { key: 'active', color: 'accent', swatch: 'bg-accent rounded-full' },
  { key: 'sessions', color: 'warning', swatch: 'bg-warning rotate-45' },
];
const chartError = ref(false);
const ready = ref(false);
let Chart;
let chart;
function draw() {
  if (!Chart || !canvas.value) return;
  chart?.destroy();
  const styles = getComputedStyle(document.documentElement);
  const color = key => styles.getPropertyValue('--color-' + key).trim();
  const date = new Intl.DateTimeFormat(formatLocale.value, { day: 'numeric', month: 'short', timeZone: 'UTC' });
  const ticks = { color: color('base-content'), maxRotation: 0 };
  chart = new Chart(canvas.value, {
    type: 'bar',
    data: {
      labels: props.data.series.map(d => date.format(new Date(d.day))),
      datasets: metrics.map((m, i) => ({
        label: t(`admin.${m.key}`), type: i === 0 ? 'bar' : 'line', order: i === 0 ? 2 : 1,
        data: props.data.series.map(d => d[m.key]),
        backgroundColor: color(m.color), borderColor: color(m.color),
        borderRadius: 4, maxBarThickness: 26, pointRadius: props.days > 30 ? 0 : 2,
        borderWidth: i === 0 ? 0 : 2.5, borderDash: i === 2 ? [5, 4] : [],
        cubicInterpolationMode: 'monotone',
      })),
    },
    options: {
      maintainAspectRatio: false, animation: false, interaction: { intersect: false, mode: 'index' },
      plugins: { legend: { display: false } },
      scales: {
        x: { grid: { display: false }, ticks: { ...ticks, maxTicksLimit: 7 } },
        y: { beginAtZero: true, suggestedMax: 1, ticks: { ...ticks, precision: 0 }, grid: { color: color('base-300') } },
      },
    },
  });
}
onMounted(async () => {
  try {
    Chart = (await import('../services/chartSetup.js')).default;
    draw();
    ready.value = true;
  } catch {
    chartError.value = true;
  }
});
watch([() => props.data, () => theme.currentTheme, formatLocale], draw, { flush: 'post' });
onUnmounted(() => chart?.destroy());
</script>

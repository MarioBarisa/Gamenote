<template>
  <div class="space-y-5 pb-6">
    <header class="flex flex-wrap items-center justify-between gap-3">
      <div>
        <div class="flex items-center gap-2">
          <h1 class="text-2xl sm:text-3xl font-extrabold">{{ $t('admin.title') }}</h1>
          <span v-if="role" class="badge badge-sm bg-base-200 border-base-content/15">
            <AchievementIcon name="shield-star" class="size-4" />{{ $t(`admin.${role}`) }}
          </span>
        </div>
        <p v-if="data" class="mt-1 text-sm text-base-content/75">
          {{ $t('admin.updated', [dateTime(data.at)]) }}
        </p>
      </div>
      <div v-if="role" class="flex flex-wrap gap-2">
        <select v-if="section === 'overview'" v-model.number="days" :aria-label="$t('admin.period')" class="select w-auto">
          <option v-for="n in [7, 30, 90]" :key="n" :value="n">{{ $t('admin.days', [n]) }}</option>
        </select>
        <button type="button" class="btn btn-square bg-base-200" :aria-label="$t('admin.refresh')" :disabled="loading" @click="load">
          <span v-if="loading" class="loading loading-spinner loading-sm"></span>
          <Icon v-else icon="mdi:refresh" class="size-5" aria-hidden="true" />
        </button>
      </div>
    </header>

    <nav v-if="role" class="grid grid-cols-2 sm:flex gap-1 bg-base-200 rounded-box p-1 sm:w-fit" :aria-label="$t('admin.title')">
      <RouterLink v-for="item in sections" :key="item" :to="sectionUrl(item)"
        class="btn border-0 shadow-none" :class="section === item ? 'btn-primary' : 'btn-ghost'"
        :aria-current="section === item ? 'page' : undefined" exact-active-class="">
        {{ $t(`admin.${item}`) }}
      </RouterLink>
    </nav>

    <div v-if="error" role="alert" class="alert bg-base-200 border-base-content/15">
      <p>{{ adminError(error) }}</p>
      <RouterLink v-if="error.message === 'denied'" to="/profile" class="btn btn-sm">{{ $t('common.profile') }}</RouterLink>
      <button v-else type="button" class="btn btn-sm" @click="load">{{ $t('common.tryAgain') }}</button>
    </div>

    <div v-if="role && isList" class="flex flex-wrap items-center gap-3">
      <input v-model="search" type="search" class="input w-full sm:max-w-sm" maxlength="254"
        :aria-label="$t('admin.search')" :placeholder="$t('admin.search')" />
      <select v-model="filter" class="select w-full sm:w-auto" :aria-label="$t('admin.filter')">
        <option v-for="f in ['all', 'sessions', 'pending', 'banned']" :key="f" :value="f">
          {{ $t(`admin.filter_${f}`) }}
        </option>
      </select>
      <RouterLink v-if="section === 'admins' && role === 'owner'" :to="sectionUrl('users')" class="btn btn-outline sm:ml-auto">
        {{ $t('admin.findAdmin') }}
      </RouterLink>
    </div>

    <div v-if="loading && !data" role="status" class="space-y-4">
      <span class="sr-only">{{ $t('admin.loading') }}</span>
      <div class="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div v-for="n in 4" :key="n" class="skeleton h-32 motion-reduce:animate-none"></div>
      </div>
      <div class="skeleton h-72 motion-reduce:animate-none"></div>
    </div>
    <template v-if="data">
      <AdminOverview v-if="section === 'overview'" :data="data" :days="days" />
      <AdminDatabase v-else-if="section === 'database'" :data="data" />
      <AdminAccounts v-else :data="data" :page="page" :days="days" :admins="section === 'admins'"
        @page="page = $event" @saved="load" @denied="fail" />
    </template>
  </div>
</template>

<script setup>
import { computed, onMounted, onUnmounted, ref, shallowRef, watch } from 'vue';
import { useRoute } from 'vue-router';
import { useUserStore } from '../stores/user.js';
import { Icon } from '../services/localIcons.js';
import { adminError, requestAdmin } from '../services/adminApi.js';
import { cpuUsage, dateTime } from '../services/adminMetrics.js';
import AchievementIcon from '../components/AchievementIcon.vue';
import AdminOverview from '../components/AdminOverview.vue';
import AdminDatabase from '../components/AdminDatabase.vue';
import AdminAccounts from '../components/AdminAccounts.vue';

const sections = ['overview', 'database', 'users', 'admins'];
const route = useRoute();
const user = useUserStore();
const actor = user.user.id;
const section = computed(() => sections.includes(route.query.section) ? route.query.section : 'overview');
const sectionUrl = item => ({ name: 'admin', query: item === 'overview' ? {} : { section: item } });
const isList = computed(() => ['users', 'admins'].includes(section.value));
const days = ref(30);
const page = ref(0);
const search = ref('');
const filter = ref('all');
const role = ref('');
const loading = ref(false);
const error = ref(null);
const data = shallowRef(null);
let current;
let debounce;
let refresh;
let previousSample;
let lastCpu = null;
let lastCheck = 0;

function fail(failure) {
  current?.abort();
  loading.value = false;
  data.value = null;
  error.value = failure;
  if (['denied','session'].includes(failure.message)) {
    role.value = '';
    previousSample = null;
    lastCpu = null;
    search.value = '';
  }
}

async function load() {
  clearTimeout(debounce);
  clearTimeout(refresh);
  current?.abort();
  current = new AbortController();
  const { signal } = current;
  loading.value = true;
  error.value = null;
  const options = isList.value ? { search: search.value, filter: filter.value, page: page.value }
    : section.value === 'overview' ? { days: days.value } : {};
  try {
    const result = await requestAdmin(actor, section.value, options, signal);
    if (signal.aborted) return;
    if (isList.value && page.value && !result.accounts.length) {
      page.value = Math.max(0, Math.ceil(result.total / 20) - 1);
      return;
    }
    if (section.value === 'database') {
      if (previousSample?.sampledAt !== result.resources?.sampledAt) {
        lastCpu = cpuUsage(previousSample, result.resources);
        previousSample = result.resources;
      }
      result.cpu = lastCpu;
      if (!document.hidden) refresh = setTimeout(load, 60_000);
    }
    role.value = result.role;
    data.value = result;
    lastCheck = Date.now();
    loading.value = false;
  } catch (failure) {
    if (!signal.aborted) fail(failure);
  }
}

watch(section, () => {
  search.value = '';
  filter.value = 'all';
  page.value = 0;
}, { flush: 'sync' });
watch([search, filter], () => { page.value = 0; }, { flush: 'sync' });
watch([section, days, page, search, filter], (values, old) => {
  current?.abort();
  clearTimeout(debounce);
  clearTimeout(refresh);
  data.value = null;
  if (!role.value && error.value) return;
  loading.value = true;
  if (values[0] === old[0] && values[3] !== old[3]) debounce = setTimeout(load, 350);
  else load();
}, { immediate: true });

function visibilityChanged() {
  clearTimeout(refresh);
  if (document.hidden || !data.value || loading.value) return;
  if (Date.now() - lastCheck >= 60_000) load();
  else if (section.value === 'database') refresh = setTimeout(load, 60_000);
}
onMounted(() => document.addEventListener('visibilitychange', visibilityChanged));
onUnmounted(() => {
  current?.abort();
  clearTimeout(refresh);
  clearTimeout(debounce);
  document.removeEventListener('visibilitychange', visibilityChanged);
});
</script>

<template>
  <section class="card bg-base-200 border border-base-content/5">
    <div class="card-body gap-3">
      <h2 class="text-lg font-bold">{{ $t(admins ? 'admin.admins' : 'admin.users') }} · {{ number(data.total) }}</h2>
      <p v-if="admins" class="text-base-content/75">{{ $t('admin.roleHint') }}</p>
      <p v-else class="text-base-content/75">{{ $t('admin.sessionsHint') }}</p>
      <div v-if="data.accounts.length" class="min-w-0">
        <table class="table table-sm table-fixed">
          <thead>
            <tr>
              <th scope="col">{{ $t('admin.account') }}</th>
              <th scope="col" class="hidden md:table-cell w-40">{{ $t('admin.state') }}</th>
              <th scope="col" class="hidden xl:table-cell w-52">{{ $t(admins ? 'admin.grantedAt' : 'admin.registered') }}</th>
              <th scope="col" class="hidden lg:table-cell w-52">{{ $t('admin.lastSignIn') }}</th>
              <th scope="col" class="hidden md:table-cell w-28 text-right">{{ $t('admin.sessions') }}</th>
              <th scope="col" class="w-16 sm:w-32"><span class="sr-only">{{ $t('admin.detail') }}</span></th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="row in data.accounts" :key="row.id" class="hover:bg-base-300/50">
              <th scope="row" class="font-normal pl-0 sm:pl-3">
                <div class="flex items-center gap-3">
                  <span class="hidden sm:grid size-10 shrink-0 place-items-center rounded-full bg-base-300 font-bold" aria-hidden="true">
                    {{ (row.name || row.email || '?').slice(0, 1).toUpperCase() }}
                  </span>
                  <div class="min-w-0 [overflow-wrap:anywhere]">
                    <div class="font-semibold">{{ row.name || row.username || row.email || row.id }}</div>
                    <div v-if="row.name || row.username" class="text-base-content/75">{{ row.email }}</div>
                    <div v-if="row.username && row.name" class="text-xs text-base-content/75">@{{ row.username }}</div>
                    <div class="md:hidden mt-1 text-xs">{{ state(row) }} · {{ $t('admin.sessions') }} {{ number(row.sessions) }}</div>
                  </div>
                </div>
              </th>
              <td class="hidden md:table-cell">
                <span class="badge badge-sm" :class="row.bannedUntil ? 'badge-error' : row.role ? 'badge-primary' : 'badge-ghost'">
                  {{ state(row) }}
                </span>
              </td>
              <td class="hidden xl:table-cell">{{ dateTime(admins ? row.grantedAt : row.registered) }}</td>
              <td class="hidden lg:table-cell">{{ dateTime(row.lastSignIn) }}</td>
              <td class="hidden md:table-cell text-right tabular-nums">{{ number(row.sessions) }}</td>
              <td class="text-right pr-0">
                <button class="btn btn-ghost btn-sm" type="button" :aria-label="$t('admin.open', [row.email || row.id])" @click="selected = row">
                  <span class="hidden sm:inline">{{ $t('admin.detail') }}</span>
                  <svg viewBox="0 0 24 24" class="size-4" stroke="currentColor" fill="none" stroke-width="2" aria-hidden="true">
                    <path d="m9 6 6 6-6 6" />
                  </svg>
                </button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      <p v-else class="py-8 text-center" role="status">{{ $t('ux.noResults') }}</p>
      <div v-if="data.total > 20" class="flex justify-between items-center gap-2">
        <button class="btn btn-sm" type="button" :disabled="!page" @click="$emit('page', page - 1)">{{ $t('admin.previous') }}</button>
        <span>{{ page + 1 }} / {{ Math.ceil(data.total / 20) }}</span>
        <button class="btn btn-sm" type="button" :disabled="(page + 1) * 20 >= data.total" @click="$emit('page', page + 1)">{{ $t('admin.next') }}</button>
      </div>
    </div>
  </section>
  <AdminAccountDialog v-if="selected" :account="selected" :role="data.role" :days="days"
    @close="selected = null" @saved="saved" @denied="$emit('denied', $event)" />
</template>

<script setup>
import { ref, watch } from 'vue';
import { t } from '../i18n/index.js';
import { dateTime, number } from '../services/adminMetrics.js';
import AdminAccountDialog from './AdminAccountDialog.vue';

const props = defineProps({ data: Object, page: Number, days: Number, admins: Boolean });
const emit = defineEmits(['page', 'saved', 'denied']);
const selected = ref(null);

watch(() => props.data, (data, previous) => {
  const account = selected.value;
  if (!account) return;
  const updated = data.accounts.find(row => row.id === account.id);
  const fields = ['role', 'bannedUntil', 'email', 'confirmed', 'mfa'];
  if (!updated || data.role !== previous.role || fields.some(key => updated[key] !== account[key])) {
    selected.value = null;
    return;
  }
  selected.value = updated;
});

function state(row) {
  if (row.role) return t(`admin.${row.role}`);
  if (row.bannedUntil) return t('admin.filter_banned');
  return t(row.confirmed ? 'admin.confirmed' : 'admin.filter_pending');
}
function saved() {
  selected.value = null;
  emit('saved');
}
</script>

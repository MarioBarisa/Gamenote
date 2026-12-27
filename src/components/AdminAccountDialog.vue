<template>
  <MfaDialog :title="$t(action ? `admin.${action}` : 'admin.detail')" :busy="busy" @close="$emit('close')">
    <div class="min-w-0 [overflow-wrap:anywhere]">
      <p class="font-bold text-lg">{{ account.name || account.username }}</p>
      <p>{{ account.email }}</p>
      <div class="flex items-center gap-2 mt-1">
        <code class="min-w-0 text-xs select-all">{{ account.id }}</code>
        <button type="button" class="btn btn-ghost btn-sm" @click="copyId">{{ $t('ux.copy') }}</button>
      </div>
      <p role="status" class="text-sm">{{ copyNotice && $t(copyNotice) }}</p>
    </div>
    <template v-if="!action">
      <dl class="grid grid-cols-2 gap-3 text-sm">
        <div v-for="item in info" :key="item[0]" class="min-w-0">
          <dt class="text-base-content/75">{{ $t(`admin.${item[0]}`) }}</dt>
          <dd class="font-semibold">{{ item[1] }}</dd>
        </div>
      </dl>
      <div class="flex flex-wrap gap-2 items-center justify-between border-t border-base-content/10 pt-3">
        <h3 class="font-semibold">{{ $t('admin.activity') }}</h3>
        <select v-model.number="period" :aria-label="$t('admin.period')" class="select select-sm w-auto">
          <option v-for="n in [7, 30, 90]" :key="n" :value="n">{{ $t('admin.days', [n]) }}</option>
        </select>
      </div>
      <div v-if="loading" role="status" class="skeleton h-32 motion-reduce:animate-none"><span class="sr-only">{{ $t('admin.loading') }}</span></div>
      <div v-else-if="error" class="alert" role="alert">
        {{ adminError(error) }}
        <button type="button" class="btn btn-sm" @click="load">{{ $t('common.tryAgain') }}</button>
      </div>
      <template v-else-if="detail">
        <dl class="grid grid-cols-2 gap-3 text-sm">
          <div v-for="key in ['starts', 'added', 'lastStart', 'lastChange', 'games', 'groups', 'bytes']" :key="key">
            <dt class="text-base-content/75">{{ $t(`admin.${key}`) }}</dt>
            <dd class="font-semibold tabular-nums">{{ format(key) }}</dd>
          </div>
        </dl>
        <p class="text-xs text-base-content/75">{{ $t('admin.estimateHint') }}</p>
        <div v-if="account.id !== actor && !account.role" class="flex flex-wrap gap-2 border-t border-base-content/10 pt-3">
          <button v-if="account.confirmed && !account.bannedUntil && account.email" class="btn btn-sm" @click="start('reset')">{{ $t('admin.reset') }}</button>
          <button class="btn btn-sm" @click="start(account.bannedUntil ? 'unban' : 'ban')">
            {{ $t(account.bannedUntil ? 'admin.unban' : 'admin.ban') }}
          </button>
          <button v-if="role === 'owner'" class="btn btn-sm btn-outline" :disabled="!eligible" @click="start('grant')">{{ $t('admin.grant') }}</button>
          <button v-if="account.email" class="btn btn-sm btn-error" @click="start('delete')">{{ $t('admin.delete') }}</button>
          <p v-if="role === 'owner' && !eligible" class="text-xs text-base-content/75">{{ $t('admin.grantHint') }}</p>
        </div>
        <button v-else-if="role === 'owner' && account.role === 'admin'" class="btn btn-outline" @click="start('revoke')">{{ $t('admin.revoke') }}</button>
      </template>
    </template>
    <form v-else class="flex flex-col gap-4" @submit.prevent="submit">
      <p ref="message" tabindex="-1" class="text-sm">{{ $t(`admin.${action}Hint`) }}</p>
      <select v-if="action === 'ban'" v-model.number="hours" class="select w-full" :aria-label="$t('admin.duration')" :disabled="busy">
        <option v-for="n in [24,168,720]" :key="n" :value="n">{{ $t(`admin.duration${n}`) }}</option>
      </select>
      <label v-if="action === 'delete'" class="flex flex-col gap-2">
        {{ $t('admin.confirmEmail') }}
        <input v-model="confirmation" type="text" autocomplete="off" spellcheck="false" :disabled="busy" required class="input w-full" />
      </label>
      <template v-if="requireCode">
        <select v-if="factors.length > 1" v-model="factor" :disabled="busy" class="select w-full" :aria-label="$t('mfa.authenticator')">
          <option v-for="(f,i) in factors" :key="f.id" :value="f.id">{{ f.friendly_name || $t('mfa.authenticator') + ' ' + (i + 1) }}</option>
        </select>
        <MfaCodeInput v-model="code" :invalid="error?.message === 'verify'" :disabled="busy" />
      </template>
      <p v-if="error" role="alert" class="alert alert-error text-sm">{{ adminError(error) }}</p>
      <div class="flex flex-wrap justify-end gap-2">
        <button type="button" class="btn btn-ghost" :disabled="busy" @click="start('')">{{ $t('common.cancel') }}</button>
        <button type="submit" class="btn" :class="['delete','ban','revoke'].includes(action) ? 'btn-error' : 'btn-primary'"
          :disabled="busy || !valid">
          <span v-if="busy" class="loading loading-spinner loading-sm"></span>{{ $t(`admin.${action}`) }}
        </button>
      </div>
    </form>
  </MfaDialog>
</template>

<script setup>
import { computed, nextTick, onUnmounted, ref, watch } from 'vue';
import { t } from '../i18n/index.js';
import { useUserStore } from '../stores/user.js';
import { adminError, requestAdmin } from '../services/adminApi.js';
import { bytes, dateTime, number } from '../services/adminMetrics.js';
import { verifyTotp } from '../services/mfa.js';
import { notify } from '../services/notice.js';
import MfaDialog from './MfaDialog.vue';
import MfaCodeInput from './MfaCodeInput.vue';

const props = defineProps({ account: Object, role: String, days: Number });
const emit = defineEmits(['close', 'saved', 'denied']);
const user = useUserStore();
const actor = user.user.id;
const period = ref(props.days);
const detail = ref(null);
const loading = ref(false);
const busy = ref(false);
const error = ref(null);
const action = ref('');
const message = ref(null);
const confirmation = ref('');
const hours = ref(24);
const code = ref('');
const copyNotice = ref('');
const factors = computed(() => user.user?.factors?.filter(f => f.factor_type === 'totp' && f.status === 'verified') || []);
const factor = ref(factors.value[0]?.id);
const eligible = computed(() => props.account.mfa && props.account.confirmed && !props.account.bannedUntil);
const requireCode = computed(() => ['grant', 'revoke', 'delete'].includes(action.value));
const valid = computed(() => (!requireCode.value || (factor.value && code.value.length === 6))
  && (action.value !== 'delete' || confirmation.value === props.account.email));
let current;

const info = computed(() => {
  const account = props.account;
  const items = [
    ['registered', dateTime(account.registered)], ['lastSignIn', dateTime(account.lastSignIn)],
    ['sessions', number(account.sessions)], ['factor', t(account.mfa ? 'admin.yes' : 'admin.no')],
    ['email', t(account.confirmed ? 'admin.confirmed' : 'admin.filter_pending')],
  ];
  if (account.bannedUntil) items.push(['until', dateTime(account.bannedUntil)]);
  if (account.role) items.push(['role', t(`admin.${account.role}`)], ['grantedAt', dateTime(account.grantedAt)]);
  return items;
});
function format(key) {
  const value = detail.value[key];
  if (key === 'bytes') return '≈ ' + bytes(value);
  return key.startsWith('last') ? dateTime(value) : number(value);
}
async function copyId() {
  try {
    await navigator.clipboard.writeText(props.account.id);
    copyNotice.value = 'admin.copied';
  } catch {
    copyNotice.value = 'admin.manual';
  }
}
function handleError(failure) {
  if (['denied','session'].includes(failure.message)) emit('denied', failure);
  else error.value = failure;
}
async function load() {
  current?.abort();
  current = new AbortController();
  const { signal } = current;
  loading.value = true;
  error.value = null;
  try {
    const result = await requestAdmin(actor, 'account', { target: props.account.id, days: period.value }, signal);
    if (!signal.aborted) detail.value = result;
  } catch (failure) {
    if (!signal.aborted) handleError(failure);
  } finally {
    if (!signal.aborted) loading.value = false;
  }
}
watch(period, load, { immediate: true });
onUnmounted(() => current?.abort());

async function start(next) {
  action.value = next;
  confirmation.value = '';
  code.value = '';
  error.value = null;
  await nextTick();
  message.value?.focus();
}

async function submit() {
  if (!valid.value || busy.value) return;
  busy.value = true;
  error.value = null;
  const { signal } = current;
  try {
    if (requireCode.value) {
      try { await verifyTotp(factor.value, code.value); }
      catch {
        if (!signal.aborted) handleError(new Error('verify'));
        return;
      }
      finally { code.value = ''; }
    }
    if (signal.aborted || user.user?.id !== actor) return;
    const options = { target: props.account.id };
    if (action.value === 'delete') options.confirmation = confirmation.value;
    if (action.value === 'ban') options.hours = hours.value;
    const result = await requestAdmin(actor, action.value, options, signal);
    if (signal.aborted) return;
    if (result.done !== true) return handleError(new Error('unavailable'));
    notify(t(`admin.${action.value}Done`));
    emit('saved');
  } catch (failure) {
    if (!signal.aborted) handleError(failure);
  } finally {
    busy.value = false;
  }
}
</script>

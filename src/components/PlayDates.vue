<template>
  <div class="grid min-[420px]:grid-cols-2 gap-4">
    <div v-for="field in fields" :key="field.key" class="min-w-0 flex flex-col justify-end">
      <div class="flex items-center justify-between gap-1">
        <label class="font-medium text-sm" :for="id + field.suffix">{{ $t(field.label) }}</label>
        <button type="button" class="btn btn-xs btn-ghost text-primary" @click="setDate(field.key, todayISODate())">{{ $t('ux.today') }}</button>
      </div>
      <div class="flex gap-1 items-center min-h-11">
        <input type="date" :id="id + field.suffix" :value="form[field.key]" class="input input-bordered h-11 flex-1 min-w-0 px-2"
          @input="setDate(field.key, $event.target.value)" />
        <button v-if="form[field.key]" class="btn btn-sm btn-ghost btn-circle" type="button"
          :aria-label="$t('ux.clearDate') + ' · ' + $t(field.label)" @click="setDate(field.key, '')">✕</button>
      </div>
    </div>
  </div>
</template>
<script setup>
import { todayISODate } from '../services/gameForm.js';
const props = defineProps({ id: String, form: { type: Object, required: true } });
const fields = [
  { key: 'start_date', label: 'common.startDate', suffix: '-6' },
  { key: 'end_date', label: 'common.endDate', suffix: '-7' },
];
function setDate(key, date) {
  props.form[key] = date;
  if (key === 'start_date') props.form.autoStart = false;
}
</script>

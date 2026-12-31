<template>
  <GameFormDialog v-if="opened" :label="$t('common.addToGamenote')" :form="form" :busy="saving" :saved="added"
    v-slot="{ requestClose }" @close="opened = false">
      <div class="flex items-start justify-between gap-3"><h2 id="add-shared-title" class="text-xl font-bold">{{ $t('common.addToGamenote') }}</h2><button type="button" class="btn btn-sm btn-circle btn-ghost shrink-0" :aria-label="$t('addSharedGameModal.closeAddGame')" :disabled="saving" @click="requestClose">✕</button></div>
      <p class="text-sm opacity-70 mt-2">{{ $t('addSharedGameModal.youreAddingYourOwnEntry') }}</p>
      <form class="grid sm:grid-cols-2 gap-4 mt-5" @submit.prevent="save">
        <p v-if="error" role="alert" class="alert alert-error sm:col-span-2">{{ error }}</p>
        <p v-if="success" role="status" class="alert alert-success sm:col-span-2">{{ success }}</p>
        <label class="sm:col-span-2">{{ $t('common.name') }}<input v-model="form.title" class="input input-bordered w-full" required :disabled="saving || added" /></label>
        <label>{{ $t('common.platform') }}
          <select v-model="form.platform" :aria-label="$t('common.platform')" class="select select-bordered w-full" required :disabled="saving || added">
            <option value="" disabled>{{ $t('common.chooseAPlatform') }}</option>
            <option v-for="platform in platforms" :key="platform" :value="platform">{{ platform }}</option>
          </select>
        </label>
        <label>{{ $t('common.status') }}<select :aria-label="$t('common.status')" :value="form.status" @change="changeGameStatus(form, $event.target.value)" class="select select-bordered w-full" :disabled="saving || added"><option v-for="status in GAME_STATUS" :key="status.key" :value="status.key">{{ status.label }}</option></select></label>
        <label>{{ $t('common.rating') }}<select :aria-label="$t('common.rating')" v-model.number="form.rating" class="select select-bordered w-full" :disabled="saving || added"><option :value="0">{{ $t('addSharedGameModal.noRating') }}</option><option v-for="star in 5" :key="star" :value="star">{{ star }}/5</option></select></label>
        <label>{{ $t('common.hoursPlayed') }}<input v-model="form.play_time" type="number" min="0" step="1" class="input input-bordered w-full" :disabled="saving || added" /></label>
        <fieldset class="sm:col-span-2" :disabled="saving || added">
          <PlayDates id="shared-game" :form="form" />
        </fieldset>
        <label class="sm:col-span-2">{{ $t('addSharedGameModal.personalNote') }}<textarea v-model="form.notes" maxlength="10000" class="textarea textarea-bordered w-full" :disabled="saving || added"></textarea></label>
        <fieldset v-if="groups.length" class="sm:col-span-2" :disabled="saving || added"><legend class="mb-2">{{ $t('addSharedGameModal.addToGroups') }}</legend><label v-for="group in groups" :key="group.id" class="flex items-center gap-2 py-1"><input v-model="form.group_ids" type="checkbox" :value="group.id" class="checkbox checkbox-sm" />{{ group.name }}</label></fieldset>
        <div class="modal-action sm:col-span-2 flex justify-end gap-2"><button v-if="!added" class="btn btn-primary" :disabled="saving">{{ saving ? $t('common.saving') : $t('common.addToGamenote') }}</button></div>
      </form>
  </GameFormDialog>
</template>
<script setup>
import GameFormDialog from './GameFormDialog.vue';
import PlayDates from './PlayDates.vue';
import { t } from '../i18n/index.js';
import { onUnmounted, reactive, ref, watch } from 'vue';
import { supabase } from '../supabase.js';
import { celebrateGames } from '../services/gameMoments.js';
import { getFreshGames, invalidateGames } from '../services/libraryCache.js';
import { useUserStore } from '../stores/user.js';
import { newGamePlatforms, createGameForm, buildGameUpdate, progressModeForPlatform, changeGameStatus } from '../services/gameForm.js';
import { listGroups, addGameToGroup } from '../services/groupsApi.js';
import { PROGRESS_MODE_MAP } from '../constants/progressModes.js';
import { GAME_STATUS } from '../constants/gameStatus.js';
const userStore = useUserStore();
const emit = defineEmits(['added']);
const opened = ref(false);
const form = reactive(createGameForm());
const groups = ref([]);
const source = ref(null);
const saving = ref(false);
const added = ref(false);
const error = ref('');
const success = ref('');
const platforms = ref([]);
let revision = 0;
async function open(game) {
  if (!userStore.user?.id) return;
  const current = ++revision;
  source.value = game;
  const choices = newGamePlatforms(game);
  platforms.value = choices.options;
  Object.assign(form, createGameForm({ title: game.title, platform: choices.selected, genre: game.genre, publisher: game.publisher, status: 'backlog' }));
  added.value = false; error.value = ''; success.value = ''; groups.value = [];
  opened.value = true;
  try {
    const result = await listGroups(userStore.user.id);
    if (current === revision) groups.value = result;
  } catch { if (current === revision) error.value = t('addSharedGameModal.groupsCouldntBeLoadedYou'); }
}
async function save() {
  if (saving.value || added.value || !userStore.user?.id) return;
  const ownerId = userStore.user.id;
  const current = revision;
  saving.value = true; error.value = '';
  try {
    form.progress_mode = progressModeForPlatform(form.platform);
    form.progress_unit = PROGRESS_MODE_MAP[form.progress_mode].defaultUnit;
    const payload = { ...buildGameUpdate(form), user_id: ownerId };
    for (const key of ['game_api_id', 'image_url', 'background_image', 'description', 'metacritic_score', 'esrb_rating', 'release_date', 'website_url', 'developers', 'genres_list', 'platforms_list', 'publishers_list', 'screenshot_urls', 'series_games']) payload[key] = source.value[key] ?? null;
    if (current !== revision || userStore.user?.id !== ownerId) return;
    const library = getFreshGames(ownerId, { requireRealtime: false });
    const { data, error: failure } = await supabase.from('games').insert([payload]).select('id').single();
    if (failure) {
      if (current === revision) error.value = failure.code ? t('addSharedGameModal.theGameCouldntBeSaved') : failure.message || t('addSharedGameModal.theGameCouldntBeSaved');
      return;
    }
    if (current !== revision || userStore.user?.id !== ownerId) return;
    invalidateGames(ownerId);
    if (data?.id) celebrateGames(ownerId, [{ game: { ...payload, id: data.id } }], library);
    added.value = true;
    emit('added', { id: data.id, source: source.value });
    let failedGroups = false;
    for (const groupId of form.group_ids) {
      if (current !== revision || userStore.user?.id !== ownerId) return;
      try { await addGameToGroup({ user_id: ownerId, game_id: data.id, group_id: groupId }); }
      catch { failedGroups = true; }
    }
    success.value = failedGroups ? t('addSharedGameModal.gameAddedSomeGroupsWerent') : t('addSharedGameModal.theGameWasAddedTo');
  } catch (failure) { if (current === revision) error.value = failure.code ? t('addSharedGameModal.theGameCouldntBeSaved') : failure.message || t('addSharedGameModal.theGameCouldntBeSaved'); }
  finally { if (current === revision) saving.value = false; }
}
watch(() => userStore.user?.id, () => { revision++; saving.value = false; opened.value = false; });
onUnmounted(() => { revision++; });
defineExpose({ open });
</script>

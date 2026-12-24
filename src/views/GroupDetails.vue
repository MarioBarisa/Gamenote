<template>
  <div v-if="error" role="alert" class="alert alert-error mb-4">{{ error }} <button class="btn btn-sm" @click="fetchAll">{{ $t('common.tryAgain') }}</button></div>
  <div class="group-details">
    <div v-if="loading" class="space-y-6">
      <div class="skeleton h-8 w-64 max-w-full" aria-hidden="true"></div>
      <LoadingCardGrid :layout="cardSizeStore.getSizeConfig(cardSizeStore.cardSize)" />
    </div>
    <div v-else-if="!group" class="text-sm opacity-70">{{ $t('groupDetails.groupNotFound') }}</div>
    <div v-else>
      <div class="card isolate bg-base-200 shadow-xl mb-6 overflow-hidden lg:flex-row lg:items-center">
        <template v-if="posters.length">
          <img :src="posters[0].backdrop" alt="" class="absolute inset-0 -z-20 size-full object-cover blur-md opacity-40" />
          <div class="absolute inset-0 -z-10 bg-linear-to-t lg:bg-linear-to-r from-base-200 from-25% via-base-200/85 to-transparent"></div>
          <div class="poster-shelf flex items-center overflow-x-auto lg:order-last lg:w-1/2 shrink-0" :class="{ fan: posters.length <= 3 }">
            <img v-for="(poster, index) in posters" :key="poster.id" :src="poster.src" :alt="poster.title" :title="poster.title"
              :style="{ '--offset': index - (posters.length - 1) / 2 }" loading="lazy"
              class="shrink-0 rounded-xl object-cover shadow-xl ring-1 ring-white/20" />
          </div>
        </template>
        <div class="card-body min-w-0 gap-3 p-5 sm:p-7">
          <div class="flex flex-wrap items-center gap-2">
            <h1 class="text-3xl sm:text-4xl font-extrabold tracking-tight wrap-anywhere">{{ group.name }}</h1>
            <button class="btn btn-sm btn-ghost" @click="openRenameModal" :title="$t('groupDetails.renameGroup')">
              <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
              </svg>
            </button>
            <button class="btn btn-sm btn-ghost text-error" :title="$t('common.delete')" @click="confirmDelete">
              <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
              </svg>
            </button>
          </div>

          <div class="flex items-center gap-3 flex-wrap">
            <span v-if="group.type" class="badge badge-outline">{{ group.type }}</span>
            <span class="text-sm opacity-70">{{ groupGameCount(groupGames.length) }}</span>
          </div>

          <div class="flex items-center gap-3 flex-wrap">
            <label class="label">{{ $t('groupDetails.groupRating') }}</label>
            <div class="rating rating-sm">
              <input type="radio" name="group-rating" class="mask mask-star-2 bg-orange-400" value="1" v-model="groupRating" @change="saveRating" :disabled="savingRating"  :aria-label="$t('common.value1OutOf5')" />
              <input type="radio" name="group-rating" class="mask mask-star-2 bg-orange-400" value="2" v-model="groupRating" @change="saveRating" :disabled="savingRating"  :aria-label="$t('common.value2OutOf5')" />
              <input type="radio" name="group-rating" class="mask mask-star-2 bg-orange-400" value="3" v-model="groupRating" @change="saveRating" :disabled="savingRating"  :aria-label="$t('common.value3OutOf5')" />
              <input type="radio" name="group-rating" class="mask mask-star-2 bg-orange-400" value="4" v-model="groupRating" @change="saveRating" :disabled="savingRating"  :aria-label="$t('common.value4OutOf5')" />
              <input type="radio" name="group-rating" class="mask mask-star-2 bg-orange-400" value="5" v-model="groupRating" @change="saveRating" :disabled="savingRating"  :aria-label="$t('common.value5OutOf5')" />
            </div>
            <span v-if="savingRating" class="loading loading-spinner loading-xs"></span>
          </div>
          <div class="flex flex-wrap gap-x-4 gap-y-1">
            <div class="flex items-center gap-1">
              <span class="text-sm opacity-70">{{ $t('groupDetails.totalPlaytime') }}</span>
              <span class="badge badge-ghost gap-1.5">
                <svg xmlns="http://www.w3.org/2000/svg" class="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                {{ stats.hours }}h
              </span>
            </div>
            <div class="flex items-center gap-1">
              <span class="text-sm opacity-70">{{ $t('groupDetails.averageRating') }}</span>
              <span class="badge badge-ghost gap-1.5">
                <svg xmlns="http://www.w3.org/2000/svg" class="h-3.5 w-3.5 text-orange-400" fill="currentColor" viewBox="0 0 20 20">
                  <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                </svg>
                {{ stats.average }}
              </span>
            </div>
          </div>

          <div class="group-actions mt-1 flex flex-wrap items-center gap-2">
            <button class="btn btn-primary" @click="showAddModal = true">
              <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4v16m8-8H4" />
              </svg>
              {{ $t('groupDetails.addGames') }}
            </button>
            <GroupShareButton :group="group" />
          </div>
        </div>
      </div>

      <AppModal v-if="showAddModal" :label="$t('groupDetails.addGamesToGroup')" :busy="adding" @close="closeAddModal">
        <div class="modal-box max-w-lg">
          <button type="button" class="btn btn-sm btn-circle btn-ghost absolute right-2 top-2 z-20" :aria-label="$t('common.close')" :disabled="adding" @click.stop="closeAddModal">✕</button>
          <h3 class="font-bold text-lg">{{ $t('groupDetails.addGamesToGroup') }}</h3>
          <input v-model="addSearch" type="search" autofocus :disabled="adding" :placeholder="$t('groupDetails.findGame')" class="input w-full mt-3" :aria-label="$t('groupDetails.findGame')" @keydown.enter.prevent="selectOnlyResult" />
          <fieldset class="flex flex-wrap gap-2 mt-3" :disabled="adding">
            <div class="relative flex-1 min-w-32">
              <svg class="absolute left-2 top-2 z-10 size-4 pointer-events-none" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M3 4h18v13H3z M12 17v4 M7 21h10" /></svg>
              <select v-model="platform" class="select select-sm w-full pl-8" :aria-label="$t('common.platform')">
                <option value="">{{ $t('common.platform') }}</option>
                <option v-for="name in platforms" :key="name">{{ name }}</option>
              </select>
            </div>
            <div class="relative flex-1 min-w-32">
              <svg class="absolute left-2 top-2 z-10 size-4 pointer-events-none" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M4 3v18 M4 4c6-4 10 4 16 0v10c-6 4-10-4-16 0" /></svg>
              <select v-model="status" class="select select-sm w-full pl-8" :class="GAME_STATUS_SELECT_CLASS[status]" :aria-label="$t('common.status')">
                <option value="" class="text-base-content">{{ $t('common.status') }}</option>
                <option v-for="item in GAME_STATUS" :key="item.key" :value="item.key" :class="GAME_STATUS_SELECT_CLASS[item.key]">{{ item.label }}</option>
              </select>
            </div>
            <div class="join">
              <button v-for="sort in sorts" :key="sort.field" type="button" class="btn btn-sm join-item"
                :class="{ 'btn-primary': sortField === sort.field }" :aria-pressed="sortField === sort.field"
                :aria-label="$t(sort.label)" :title="$t(sort.label)" @click="sortBy(sort.field)">
                <svg class="size-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><path :d="sort.path" /></svg>
                <span v-if="sortField === sort.field">{{ ascending ? '↑' : '↓' }}</span>
              </button>
            </div>
          </fieldset>
          <label v-if="filteredAvailable.length" class="flex items-center gap-3 p-2 mt-2 text-sm font-medium cursor-pointer">
            <input type="checkbox" class="checkbox checkbox-primary checkbox-sm" :disabled="adding"
              :checked="selectedMatches === filteredAvailable.length" v-bind="{ indeterminate: selectedMatches > 0 && selectedMatches < filteredAvailable.length }"
              @change="selectMatches($event.target.checked)" />
            {{ $t('groupDetails.selectMatches', [filteredAvailable.length]) }}
          </label>
          <ul v-if="filteredAvailable.length" :key="JSON.stringify([addSearch, platform, status, sortField, ascending])" class="max-h-72 overflow-y-auto space-y-1">
            <li v-for="game in filteredAvailable" :key="game.id">
              <label class="flex items-center gap-3 p-2 rounded-lg hover:bg-base-200 cursor-pointer" :class="{ 'bg-base-200': isAddSelected(game.id) }">
                <input type="checkbox" class="checkbox checkbox-primary checkbox-sm shrink-0" :disabled="adding" :checked="isAddSelected(game.id)" @change="toggleAddSelect(game.id)" />
                <span class="flex-1 min-w-0">
                  <span class="block truncate font-semibold text-sm">{{ game.title }}</span>
                  <span class="block text-xs opacity-60">{{ [game.platform, GAME_STATUS_MAP[game.status]?.label].filter(Boolean).join(' · ') }}</span>
                </span>
              </label>
            </li>
          </ul>
          <p v-else class="text-sm opacity-70 mt-3">{{ $t(availableGames.length ? 'ux.noResults' : 'groupDetails.noGamesAvailable') }}</p>
          <p v-if="addError" role="alert" class="alert alert-error mt-2">{{ addError }}</p>
          <div class="modal-action">
            <button class="btn" @click="closeAddModal" :disabled="adding">{{ $t('common.cancel') }}</button>
            <button class="btn btn-primary" @click="confirmAddGames" :disabled="addSelectedIds.size === 0 || adding">
              <span v-if="adding" class="loading loading-spinner loading-sm"></span>
              <span v-else>{{ $t('groupDetails.add') }}{{ addSelectedIds.size }})</span>
            </button>
          </div>
        </div>
        <form method="dialog" class="modal-backdrop">
          <button @click="closeAddModal">{{ $t('common.closeLabel') }}</button>
        </form>
      </AppModal>

      <div class="flex items-center justify-between gap-2 mb-4">
        <h2 class="text-xl font-semibold">{{ $t('groupDetails.gamesInGroup') }}</h2>
        <button v-if="groupGames.length && !selectMode" type="button" class="btn btn-sm btn-circle btn-ghost"
          :aria-label="$t('groupDetails.removeGamesFromGroup')" :title="$t('groupDetails.removeGamesFromGroup')" @click="toggleSelectMode">
          <svg class="size-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
            <circle cx="12" cy="12" r="9" /><path d="M7 12h10" />
          </svg>
        </button>
      </div>
      <div v-if="selectMode" class="flex items-center justify-between gap-2 mb-4 p-3 card bg-base-200 shadow">
        <span class="text-sm font-semibold">{{ $t('groupDetails.selected') }} {{ selectedGameIds.size }}</span>
        <div class="flex gap-2">
          <button class="btn btn-sm btn-ghost" @click="toggleSelectMode">{{ $t('common.reset') }}</button>
          <button class="btn btn-sm btn-error" @click="showBulkDeleteModal = true" :disabled="selectedGameIds.size === 0 || bulkRemoving">
            {{ $t('groupDetails.deleteSelected') }}{{ selectedGameIds.size }})
          </button>
        </div>
      </div>
      <div v-if="groupGames.length === 0" class="card bg-base-200 shadow-xl">
        <div class="card-body text-center">
          <p class="text-sm opacity-70">{{ $t('groupDetails.noGamesInThisGroup') }}</p>
        </div>
      </div>
      <div :class="['grid', cardSizeStore.getSizeConfig(cardSizeStore.cardSize).container, cardSizeStore.getSizeConfig(cardSizeStore.cardSize).gap]">
        <template v-for="gg in groupGames" :key="gg.id">
          <div v-if="gg.games" class="relative cursor-pointer rounded-box" :class="{ 'ring-2 ring-primary': isSelected(gg.games.id) }" >
            <button v-if="selectMode" type="button" class="card-open-link absolute inset-0 z-10 rounded-box" :aria-label="$t('groupDetails.selectGame', [gg.games.title])" :aria-pressed="isSelected(gg.games.id)" @click="toggleSelect(gg.games.id)"></button>
            <GameCard :game="gg.games" :to="selectMode ? '' : `/game/${gg.games.id}`" lazy />
            <span v-if="selectMode" class="pointer-events-none absolute top-2 left-2 z-10 size-7 rounded-full shadow-lg flex items-center justify-center transition-all" :class="isSelected(gg.games.id) ? 'bg-primary text-primary-content' : 'bg-black/50 border-2 border-white/70'" aria-hidden="true">
              <svg v-if="isSelected(gg.games.id)" xmlns="http://www.w3.org/2000/svg" class="size-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="3" d="M5 13l4 4L19 7" />
              </svg>
            </span>
          </div>
        </template>
      </div>
    </div>

    <AppModal v-if="showBulkDeleteModal" :label="$t('groupDetails.removeGamesFromGroup')" :busy="bulkRemoving" @close="showBulkDeleteModal = false">
      <div class="modal-box">
          <button type="button" class="btn btn-sm btn-circle btn-ghost absolute right-2 top-2 z-20" :aria-label="$t('common.close')" :disabled="bulkRemoving" @click.stop="showBulkDeleteModal = false">✕</button>
        <h3 class="font-bold text-lg">{{ $t('groupDetails.removeGamesFromTheGroup') }}</h3>
        <p class="mt-2 text-sm">{{ $t('ux.stays') }}</p>
        <p class="py-3 text-sm">
          {{ $t('groupDetails.areYouSureYouWant') }}
          <strong>{{ selectedGameIds.size }} {{ selectedGameIds.size === 1 ? 'igru' : (selectedGameIds.size % 10 >= 2 && selectedGameIds.size % 10 <= 4 && (selectedGameIds.size % 100 < 12 || selectedGameIds.size % 100 > 14) ? $t('groupDetails.gamesToRemoveUnit') : $t('common.gameCountUnit')) }}</strong>
          {{ $t('groupDetails.fromTheGroup') }}{{ group?.name }}{{ $t('groupDetails.theGamesWillStayIn') }}
        </p>
        <ul class="max-h-48 overflow-y-auto space-y-1 mb-2 text-sm opacity-80 list-disc list-inside">
          <li v-for="sg in selectedGames" :key="sg.games.id">{{ sg.games.title }}</li>
        </ul>
        <div class="modal-action">
          <button @click="showBulkDeleteModal = false" class="btn" :disabled="bulkRemoving">{{ $t('common.cancel') }}</button>
          <button @click="removeSelected" class="btn btn-error" :disabled="bulkRemoving">
            <span v-if="bulkRemoving" class="loading loading-spinner loading-sm"></span>
            <span v-else>{{ $t('groupDetails.remove') }}{{ selectedGameIds.size }})</span>
          </button>
        </div>
      </div>
      <form method="dialog" class="modal-backdrop">
        <button @click="showBulkDeleteModal = false">{{ $t('common.closeLabel') }}</button>
      </form>
    </AppModal>

    <AppModal v-if="showRenameModal" :label="$t('groupDetails.renameGroup')" @close="showRenameModal = false">
      <div class="modal-box">
          <button type="button" class="btn btn-sm btn-circle btn-ghost absolute right-2 top-2 z-20" :aria-label="$t('common.close')" @click.stop="showRenameModal = false">✕</button>
        <h3 class="font-bold text-lg">{{ $t('groupDetails.renameGroup') }}</h3>
        <input v-model="renameInput" type="text" :placeholder="$t('common.groupName')" class="input input-bordered w-full mt-3" @keyup.enter="confirmRename"  :aria-label="$t('common.groupName')" />
        <div class="modal-action">
          <button class="btn" @click="showRenameModal = false">{{ $t('common.cancel') }}</button>
          <button class="btn btn-primary" @click="confirmRename" :disabled="!renameInput.trim()">{{ $t('common.save') }}</button>
        </div>
      </div>
      <form method="dialog" class="modal-backdrop">
        <button @click="showRenameModal = false">{{ $t('common.closeLabel') }}</button>
      </form>
    </AppModal>

    <AppModal v-if="showDeleteModal" :label="$t('common.confirmDeletion')" :busy="deleting" @close="showDeleteModal = false">
      <div class="modal-box">
          <button type="button" class="btn btn-sm btn-circle btn-ghost absolute right-2 top-2 z-20" :aria-label="$t('common.close')" :disabled="deleting" @click.stop="showDeleteModal = false">✕</button>
        <h3 class="font-bold text-lg">{{ $t('common.confirmDeletion') }}</h3>
        <p class="py-4">{{ $t('groupDetails.areYouSureYouWantToDeleteThe') }}{{ group.name }}{{ $t('groupDetails.allGamesWillBeRemoved') }}</p>
        <div class="modal-action">
          <button @click="deleteGroupConfirmed" class="btn btn-error" :disabled="deleting">
            <span v-if="deleting" class="loading loading-spinner"></span>
            <span v-else>{{ $t('common.delete') }}</span>
          </button>
          <button @click="showDeleteModal = false" class="btn">{{ $t('common.cancel') }}</button>
        </div>
      </div>
    </AppModal>
  </div>
</template>

<script>
import { GAME_STATUS, GAME_STATUS_MAP, GAME_STATUS_SELECT_CLASS, statusFromLegacy } from '../constants/gameStatus.js';
import { t } from '../i18n/index.js';
import AppModal from '../components/AppModal.vue';
import { usePageTitle } from '../composables/usePageTitle';
import { fetchUserRows } from '../services/libraryData';
import { ref, onMounted, onBeforeUnmount, watch, computed } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useUserStore } from '../stores/user';
import { useCardSizeStore } from '../stores/cardSize';
import { supabase } from '../supabase';
import { groupGameCount, groupStats } from '../services/groupPresentation.js';
import GroupShareButton from '../components/GroupShareButton.vue';
import GameCard from '../components/GameCard.vue';
import LoadingCardGrid from '../components/LoadingCardGrid.vue';
import { getGroup, listGroupGames, updateGroup, removeGameFromGroup, addGamesToGroup, deleteGroup } from '../services/groupsApi';

export default {
  components: { AppModal, GroupShareButton, GameCard, LoadingCardGrid },
  setup() {
    const route = useRoute();
    const router = useRouter();
    const userStore = useUserStore();
    const cardSizeStore = useCardSizeStore();
    const loading = ref(true);
    const savingRating = ref(false);
    const adding = ref(false);
    const deleting = ref(false);
    const group = ref(null);
    usePageTitle(() => String(group.value?.id) === String(route.params.id) ? group.value?.name : '');
    const groupGames = ref([]);
    const groupRating = ref(0);
    const allUserGames = ref([]);
    const showAddModal = ref(false);
    const showRenameModal = ref(false);
    const renameInput = ref('');
    const addSelectedIds = ref(new Set());
    const platform = ref('');
    const status = ref('');
    const sortField = ref('');
    const ascending = ref(false);
    const platforms = computed(() => [...new Set(availableGames.value.map(game => game.platform).filter(Boolean))].sort());
    const sorts = [
      { field: 'play_time', label: 'common.playtime', path: 'M12 7v5l3 2 M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0' },
      { field: 'rating', label: 'common.rating', path: 'M12 2l3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1z' },
      { field: 'created_at', label: 'groupDetails.dateAdded', path: 'M4 5h16v16H4z M4 10h16 M8 3v4 M16 3v4' }
    ];
    function sortBy(field) {
      if (sortField.value !== field) {
        sortField.value = field;
        ascending.value = false;
      } else if (!ascending.value) ascending.value = true;
      else sortField.value = '';
    }
    const addSearch = ref('');
    const addError = ref('');
    const showDeleteModal = ref(false);
    const selectMode = ref(false);
    const selectedGameIds = ref(new Set());
    const showBulkDeleteModal = ref(false);
    const bulkRemoving = ref(false);

    const selectedGames = computed(() =>
      groupGames.value.filter(gg => gg.games && selectedGameIds.value.has(gg.games.id))
    );

    const posters = computed(() => {
      const images = [];
      for (const { games } of groupGames.value) {
        if (!games) continue;
        images.push({ id: games.id, title: games.title, backdrop: games.background_image || games.image_url || '/game-placeholder.svg', src: games.image_url || games.background_image || '/game-placeholder.svg' });
      }
      return images;
    });

    const availableGames = computed(() => {
      const gamesInGroup = new Set(groupGames.value.map(gg => gg.games?.id));
      return allUserGames.value.filter(game => !gamesInGroup.has(game.id));
    });

    const filteredAvailable = computed(() => {
      const query = addSearch.value.trim().toLowerCase();
      const terms = query.split(/\s+/);
      const matches = availableGames.value.filter(game => {
        if (platform.value && game.platform !== platform.value) return false;
        if (status.value && game.status !== status.value) return false;
        const text = `${game.title || ''} ${game.platform || ''}`.toLowerCase();
        return terms.every(term => text.includes(term));
      });
      const field = sortField.value;
      if (!field) return matches;
      return matches.sort((a, b) => {
        if (a[field] == null || b[field] == null) return Number(a[field] == null) - Number(b[field] == null);
        const delta = field === 'created_at' ? Date.parse(a[field]) - Date.parse(b[field]) : a[field] - b[field];
        return ascending.value ? delta : -delta;
      });
    });

    const selectedMatches = computed(() => filteredAvailable.value.filter(game => addSelectedIds.value.has(game.id)).length);

    function selectMatches(checked) {
      for (const game of filteredAvailable.value) {
        if (checked) addSelectedIds.value.add(game.id);
        else addSelectedIds.value.delete(game.id);
      }
    }

    function selectOnlyResult(event) {
      if (event.isComposing || filteredAvailable.value.length !== 1) return;
      addSelectedIds.value.add(filteredAvailable.value[0].id);
      addSearch.value = '';
    }

    const stats = computed(() => groupStats(groupGames.value.map(entry => entry.games)));

    const error = ref('');
    let loadVersion = 0;
    const fetchAll = async () => {
      const version = ++loadVersion;
      const groupId = route.params.id;
      const userId = userStore.user?.id;
      group.value = null;
      groupGames.value = [];
      showRenameModal.value = false;
      closeAddModal();
      showDeleteModal.value = false;
      showBulkDeleteModal.value = false;
      selectedGameIds.value.clear();
      error.value = '';
      loading.value = true;
      try {
        if (!userId) return;
        const [item, links, games] = await Promise.all([
          getGroup(groupId, userId), listGroupGames(groupId, userId),
          fetchUserRows(supabase, 'games', userId, { columns: 'id,title,platform,status,currently_playing,end_date,play_time,rating,created_at', order: 'title' })
        ]);
        if (version !== loadVersion || userId !== userStore.user?.id) return;
        group.value = item;
        groupRating.value = item?.rating || 0;
        groupGames.value = links;
        allUserGames.value = games.map(game =>
          game.status ? game : { ...game, status: statusFromLegacy(game) }
        );
      } catch (failure) {
        if (version === loadVersion) error.value = failure.message || t('groupDetails.couldntLoadTheGroup');
      } finally {
        if (version === loadVersion) loading.value = false;
      }
    };

    const saveRating = async () => {
      if (!group.value || !userStore.user) return;
      savingRating.value = true;
      try {
        await updateGroup(group.value.id, userStore.user.id, { rating: Number(groupRating.value) || null });
      } catch (failure) {
        error.value = failure.message || t('groupDetails.theChangeWasntSavedTry');
      } finally {
        savingRating.value = false;
      }
    };

    const openRenameModal = () => {
      renameInput.value = group.value?.name || '';
      showRenameModal.value = true;
    };

    const confirmRename = async () => {
      if (!group.value || !userStore.user || !renameInput.value.trim()) return;
      const groupId = group.value.id;
      const userId = userStore.user.id;
      try {
        await updateGroup(groupId, userId, { name: renameInput.value.trim() });
        if (group.value?.id !== groupId || userStore.user?.id !== userId) return;
        group.value.name = renameInput.value.trim();
        showRenameModal.value = false;
      } catch (e) {
        error.value = e.message || t('groupDetails.theNameCouldntBeSaved');
      }
    };

    const isAddSelected = (gameId) => addSelectedIds.value.has(gameId);

    const toggleAddSelect = (gameId) => {
      if (addSelectedIds.value.has(gameId)) {
        addSelectedIds.value.delete(gameId);
      } else {
        addSelectedIds.value.add(gameId);
      }
    };

    const closeAddModal = () => {
      showAddModal.value = false;
      addSelectedIds.value.clear();
      addSearch.value = '';
      platform.value = status.value = sortField.value = '';
      ascending.value = false;
      addError.value = '';
    };

    const confirmAddGames = async () => {
      if (adding.value || !userStore.user || !group.value || addSelectedIds.value.size === 0) return;
      const version = loadVersion;
      const userId = userStore.user.id;
      const groupId = group.value.id;
      addError.value = '';
      adding.value = true;
      try {
        await addGamesToGroup(userId, groupId, [...addSelectedIds.value]);
        if (version !== loadVersion || userId !== userStore.user?.id) return;
        closeAddModal();
        await fetchAll();
      } catch {
        if (version === loadVersion) addError.value = t('groupDetails.theChangeWasntSavedTry');
      } finally {
        adding.value = false;
      }
    };

    const removeGame = async (gameId) => {
      if (!userStore.user || !group.value) return;
      try {
        await removeGameFromGroup({ user_id: userStore.user.id, group_id: group.value.id, game_id: gameId });
        await fetchAll();
      } catch (failure) { error.value = failure.message || t('groupDetails.removalFailed'); }
    };

    const navigateToGame = (id) => {
      router.push(`/game/${id}`);
    };

    const toggleSelectMode = () => {
      selectMode.value = !selectMode.value;
      selectedGameIds.value.clear();
      showBulkDeleteModal.value = false;
    };

    const isSelected = (gameId) => selectedGameIds.value.has(gameId);

    const toggleSelect = (gameId) => {
      if (selectedGameIds.value.has(gameId)) {
        selectedGameIds.value.delete(gameId);
      } else {
        selectedGameIds.value.add(gameId);
      }
    };

    const removeSelected = async () => {
      if (!userStore.user || !group.value || selectedGameIds.value.size === 0) return;
      bulkRemoving.value = true;
      try {
        for (const gameId of selectedGameIds.value) {
          await removeGameFromGroup({ user_id: userStore.user.id, group_id: group.value.id, game_id: gameId });
        }
        selectedGameIds.value.clear();
        showBulkDeleteModal.value = false;
        selectMode.value = false;
        await fetchAll();
      } catch (failure) {
        error.value = failure.message || t('groupDetails.theChangeWasntSavedTry');
      } finally {
        bulkRemoving.value = false;
      }
    };

    const confirmDelete = () => {
      showDeleteModal.value = true;
    };

    const deleteGroupConfirmed = async () => {
      if (!group.value || !userStore.user) return;
      deleting.value = true;
      try {
        await deleteGroup(group.value.id, userStore.user.id);
        router.push('/groups');
      } catch (failure) {
        error.value = failure.message || t('groupDetails.theChangeWasntSavedTry');
      } finally {
        deleting.value = false;
        showDeleteModal.value = false;
      }
    };

    onMounted(fetchAll);
    watch([() => route.params.id, () => userStore.user?.id], fetchAll);
    onBeforeUnmount(() => { loadVersion++; });

    return { fetchAll, groupGameCount,
      loading, error,
      group, 
      groupGames, 
      cardSizeStore,
      navigateToGame,
      selectMode,
      selectedGameIds,
      selectedGames,
      showBulkDeleteModal,
      bulkRemoving,
      toggleSelectMode,
      isSelected,
      toggleSelect,
      removeSelected,
      groupRating, 
      stats,
      savingRating, 
      saveRating, 
      removeGame,
      posters,
      availableGames,
      filteredAvailable,
      showAddModal,
      addSelectedIds,
      GAME_STATUS, GAME_STATUS_MAP, GAME_STATUS_SELECT_CLASS, platform, platforms, status, sorts, sortBy, sortField, ascending,
      addSearch, addError, selectedMatches, selectMatches, selectOnlyResult,
      isAddSelected,
      toggleAddSelect,
      closeAddModal,
      confirmAddGames,
      adding,
      showRenameModal,
      renameInput,
      openRenameModal,
      confirmRename,
      showDeleteModal,
      deleting,
      confirmDelete,
      deleteGroupConfirmed
    };
  }
};
</script>

<style scoped>
@media (width < 30rem) {
  .group-actions :deep(.btn) {
    flex: 1 1 auto;
    font-size: 0.8125rem;
    padding-inline: 0.5rem;
    gap: 0.25rem;
  }
}

.poster-shelf {
  padding: 2rem;
  gap: 0.75rem;
  scrollbar-width: thin;
}

.poster-shelf img {
  width: clamp(5rem, 24vw, 8rem);
  aspect-ratio: 3 / 4;
}

.poster-shelf:not(.fan) img:first-child { margin-left: auto; }
.poster-shelf:not(.fan) img:last-child { margin-right: auto; }

.fan {
  justify-content: center;
  gap: 0;
  overflow: hidden;
}

.fan img {
  --offset: 0;
  position: relative;
  margin-inline: -0.5rem;
  transform: translateY(calc(var(--offset) * var(--offset) * 0.5rem)) rotate(calc(var(--offset) * 8deg));
}

.fan img:nth-child(2):not(:hover) { z-index: 1; }

@media (width >= 64rem) {
  .fan img { width: clamp(9rem, 13vw, 11rem); }
}

@media (hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference) {
  .poster-shelf img { transition: transform 200ms ease; }
  .poster-shelf:not(.fan) img:hover {
    z-index: 2;
    transform: translateY(-0.4rem) scale(1.05);
  }
}
</style>

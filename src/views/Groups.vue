<template>
  <div v-if="error && !showCreateModal" role="alert" class="alert alert-error mb-4">{{ error }} <button class="btn btn-sm" @click="fetchGroups">{{ $t('common.tryAgain') }}</button></div>
  <div class="groups-page">
    <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6">
      <h1 class="text-2xl sm:text-3xl font-bold">{{ $t('common.groups') }}</h1>
      <button class="btn btn-primary w-full sm:w-auto" @click="showCreateModal = true">
        {{ $t('groups.addGroup') }}
      </button>
    </div>

    <!-- Create Group Modal -->
    <AppModal v-if="showCreateModal" :busy="creating" :label="$t('groups.newGroup')" @close="closeCreateModal">
      <div class="modal-box p-0 bg-base-200 shadow-2xl w-full max-w-md">
        <div class="card-body space-y-4">
          <div class="flex justify-between items-start">
            <h2 class="text-lg font-bold">{{ $t('groups.newGroup') }}</h2>
            <button class="btn btn-ghost btn-sm" :disabled="creating" :aria-label="$t('common.close')" @click="closeCreateModal">✕</button>
          </div>
          <p v-if="createError" role="alert" class="alert alert-error">{{ createError }}</p>
          <div class="form-control">
            <label class="label"><span class="label-text">{{ $t('common.groupName') }}</span></label>
            <input v-model="newGroupName" class="input input-bordered w-full" :placeholder="$t('groups.eGSoulslikeCollection')" />
          </div>
          <div class="form-control">
            <label class="label"><span class="label-text">{{ $t('groups.groupType') }}</span></label>
            <select v-model="newGroupType" class="select select-bordered w-full">
              <option value="collection">Collection</option>
              <option value="franchise">Franchise</option>
              <option value="trilogy">Trilogy</option>
            </select>
          </div>
          <div class="flex justify-end gap-2 pt-2">
            <button class="btn btn-ghost" @click="closeCreateModal">{{ $t('common.cancel') }}</button>
            <button class="btn btn-primary" @click="createNewGroup" :disabled="creating || !newGroupName.trim()">
              <span v-if="creating" class="loading loading-spinner"></span>
              <span v-else>{{ $t('groups.create') }}</span>
            </button>
          </div>
        </div>
      </div>
    </AppModal>

    <!-- Groups List -->
    <LoadingCardGrid v-if="loading" :layout="groupLayout" variant="groups" banner :label="$t('common.loadingGroupsLabel')" />
    <div v-else-if="!error">
      <div v-if="groups.length" class="flex flex-wrap gap-2 mb-4">
        <input type="search" class="input flex-1 min-w-40" v-model="query" :placeholder="$t('ux.groupsSearch')" :aria-label="$t('ux.groupsSearch')" />
        <select class="select w-auto" v-model="order" :aria-label="$t('libraryToolbar.sort')">
          <option value="name">{{ $t('libraryToolbar.nameAZ') }}</option>
          <option value="count">{{ $t('ux.byCount') }}</option>
        </select>
      </div>
      <p v-if="groups.length && !groupsWithGames.length" role="status">{{ $t('ux.noResults') }}</p>
      <div v-if="groups.length === 0" class="card bg-base-200 shadow-xl">
        <div class="card-body text-center">
          <p class="text-sm opacity-70">{{ $t('groups.noGroupsYetCreateYour') }}</p>
        </div>
      </div>
      <div class="grid" :class="[groupLayout.container, groupLayout.gap]">
        <GroupCard v-for="group in groupsWithGames" :key="group.id" :group="group" @open="openGroup(group.id)" />
      </div>
    </div>
  </div>
</template>

<script>
import { t } from '../i18n/index.js';
import LoadingCardGrid from '../components/LoadingCardGrid.vue';
import AppModal from '../components/AppModal.vue';
import GroupCard from '../components/GroupCard.vue';
import { GROUP_LAYOUT } from '../constants/groupLayout.js';
import { supabase } from '../supabase';
import { fetchUserRows } from '../services/libraryData';
import { ref, onMounted, computed } from 'vue';
import { useRouter } from 'vue-router';
import { useUserStore } from '../stores/user';
import { groupPosters } from '../services/groupPresentation.js';
import { listGroups, createGroup } from '../services/groupsApi';

export default {
  components: { AppModal, LoadingCardGrid, GroupCard },
  setup() {
    const groupLayout = GROUP_LAYOUT;
    const router = useRouter();
    const userStore = useUserStore();
    const loading = ref(true);
    const creating = ref(false);
    const groups = ref([]);
    const groupGamesMap = ref({});
    const newGroupName = ref('');
    const newGroupType = ref('collection');
    const showCreateModal = ref(false);

    const error = ref('');
    const fetchGroups = async () => {
      error.value = '';
      loading.value = true;
      try {
        if (!userStore.user) return;
        groups.value = await listGroups(userStore.user.id);
        
        const links = await fetchUserRows(supabase, 'game_groups', userStore.user.id, { columns: 'group_id, games:game_id(image_url, background_image, rating)' });
        const map = {};
        for (const link of links) {
          if (!map[link.group_id]) map[link.group_id] = [];
          map[link.group_id].push(link);
        }
        groupGamesMap.value = map;
      } catch (failure) {
        error.value = failure.message || t('groups.groupsCouldntBeLoaded');
      } finally {
        loading.value = false;
      }
    };

    const query = ref('');
    const order = ref('name');
    const createError = ref('');
    const groupsWithGames = computed(() => {
      return groups.value.map(group => {
        const games = groupGamesMap.value[group.id] || [];
        const gameImages = groupPosters(games.map(link => link.games));
        
        return {
          ...group,
          gameImages,
          gameCount: games.length
        };
      }).filter(group => group.name.toLowerCase().includes(query.value.trim().toLowerCase()))
        .sort((a, b) => (order.value === 'count' && b.gameCount - a.gameCount) || a.name.localeCompare(b.name));
    });

    const createNewGroup = async () => {
      if (creating.value || !newGroupName.value.trim() || !userStore.user) return;
      createError.value = '';
      creating.value = true;
      try {
        await createGroup({ user_id: userStore.user.id, name: newGroupName.value.trim(), type: newGroupType.value });
        query.value = '';
        newGroupName.value = '';
        newGroupType.value = 'collection';
        showCreateModal.value = false;
        await fetchGroups();
      } catch (failure) {
        createError.value = failure.message || t('common.theGroupWasntSaved');
      } finally {
        creating.value = false;
      }
    };

    const closeCreateModal = () => {
      if (creating.value) return;
      createError.value = '';
      showCreateModal.value = false;
    };

    const openGroup = (id) => router.push(`/groups/${id}`);

    onMounted(fetchGroups);

    return {
      query, order, fetchGroups, createError, groupLayout,
      error, loading,
      creating, 
      groups, 
      groupsWithGames,
      newGroupName, 
      newGroupType, 
      createNewGroup, 
      openGroup,
      showCreateModal,
      closeCreateModal
    };
  }
};
</script>

<template>
  <div class="flex flex-col gap-4 min-w-0" :aria-busy="loading">
    <div v-if="loading" role="status" class="flex justify-center p-4">
      <span class="loading loading-spinner"></span><span class="sr-only">{{ $t('catalog.loading') }}</span>
    </div>
    <template v-else-if="similar">
      <ul v-if="games?.length" class="grid grid-cols-2 sm:grid-cols-[repeat(auto-fit,minmax(min(100%,13rem),1fr))] gap-2 sm:gap-3" :class="{ 'lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5 lg:gap-4': wide }">
        <li v-for="entry in games" :key="entry.id">
          <button type="button" @click="selected = entry" :class="{ 'lg:p-4 lg:gap-4': wide }" class="w-full text-center sm:text-left group relative isolate flex flex-col sm:flex-row items-center gap-2 sm:gap-2.5 p-2 sm:p-2.5 rounded-box bg-base-200 overflow-hidden h-full hover:ring-2 hover:ring-primary">
            <template v-if="entry.background_image_additional">
              <img :src="entry.background_image_additional" alt="" loading="lazy" class="absolute inset-0 -z-20 w-full h-full object-cover motion-safe:transition-transform motion-safe:group-hover:scale-105" />
              <span class="absolute inset-0 -z-10 bg-gradient-to-r from-black/90 via-black/75 to-black/65"></span>
            </template>
            <img :class="{ 'lg:w-16': wide }" class="w-16 min-[360px]:w-20 sm:w-10 aspect-[2/3] rounded-md object-cover shrink-0 shadow" :src="entry.background_image || '/game-placeholder.svg'" alt="" loading="lazy" />
            <span class="text-xs sm:text-sm leading-snug font-semibold [overflow-wrap:anywhere] max-w-full" :class="{ 'text-white': entry.background_image_additional, 'lg:text-base': wide }">{{ entry.name }}
              <span v-if="entry.released" class="block text-xs font-normal opacity-80 mt-1">{{ entry.released.slice(0, 4) }}</span>
            </span>
          </button>
        </li>
      </ul>
      <p v-else-if="!failed">{{ $t('catalog.noSimilar') }}</p>
      <AppModal v-if="selected" :label="selected.name" @close="selected = null">
        <div class="modal-box w-[calc(100%-1rem)] sm:w-[calc(100%-3rem)] max-w-7xl max-h-[calc(100dvh-2rem)] sm:max-h-[calc(100dvh-3rem)] overscroll-contain px-2 sm:px-4 pt-0 lg:pt-3 pb-3">
          <header class="sticky top-0 z-10 bg-base-100 flex items-center justify-between gap-3 py-2 lg:h-0 lg:py-0 lg:justify-end">
            <h2 class="font-bold text-lg truncate lg:hidden">{{ selected.name }}</h2>
            <router-link :to="previewUrl"
              target="_blank" rel="noopener noreferrer" class="btn btn-sm btn-outline ml-auto shrink-0 lg:hidden" :aria-label="$t('catalog.openInTab')" :title="$t('catalog.openInTab')">
              <span class="hidden sm:inline">{{ $t('catalog.openInTab') }}</span>
              <svg aria-hidden="true" class="size-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M6 18 18 6M7 6h11v11"/></svg>
            </router-link>
            <form method="dialog" class="lg:absolute lg:top-2 lg:right-2">
              <button autofocus class="btn btn-sm btn-circle btn-ghost lg:bg-black/70 lg:text-white lg:hover:bg-black/90" :aria-label="$t('publicLibrary.closeGame')">✕</button>
            </form>
          </header>
          <ApiGameDetails v-if="previewId" :key="previewId" :preview-game-id="previewId" :preview-gallery="selected?.gallery" dialog-preview @preview="selected = $event">
            <template #previewAction>
              <router-link :to="previewUrl" target="_blank" rel="noopener noreferrer" class="hidden lg:inline-flex btn btn-outline h-12">
                {{ $t('catalog.openInTab') }}
                <svg aria-hidden="true" class="size-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M6 18 18 6M7 6h11v11"/></svg>
              </router-link>
            </template>
          </ApiGameDetails>
        </div>
      </AppModal>
    </template>
    <template v-else-if="details">
      <section v-if="times.length || (wide && !failed)" class="rounded-box bg-base-200 bg-gradient-to-br from-primary/10 to-transparent p-2.5 sm:p-4">
        <h3 class="flex gap-2 items-center font-bold text-sm">
          <svg aria-hidden="true" class="size-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><circle cx="12" cy="12" r="9"/><path d="M12 6v6l4 2"/></svg>
          {{ $t('catalog.duration') }}
        </h3>
        <p v-if="!times.length" class="mt-2 text-sm text-base-content/80">{{ $t('catalog.noDuration') }}</p>
        <dl v-else class="flex gap-2 sm:gap-4 mt-3">
          <div v-for="item in times" :key="item.key" class="min-w-0 flex-1 flex flex-col gap-1">
            <dt class="text-xs text-base-content/80 leading-tight text-balance wrap-anywhere">
              <Icon :icon="item.icon" aria-hidden="true" class="hidden sm:inline-block size-4 mr-1 align-text-bottom" />
              {{ $t(item.key) }}
            </dt>
            <dd class="mt-auto font-bold text-sm min-[360px]:text-base sm:text-xl tabular-nums wrap-anywhere">{{ item.hours }} h</dd>
          </div>
        </dl>
      </section>
      <dl class="grid grid-cols-2 gap-3 sm:gap-x-5 sm:gap-y-4 text-sm">
        <div v-for="field in fields" :key="field.key" class="relative sm:pl-11 min-w-0 [overflow-wrap:anywhere]">
          <dt class="text-xs text-base-content/80 mb-1 flex items-center gap-1.5">
            <span class="sm:absolute top-0 left-0 grid place-items-center shrink-0 size-5 sm:size-8 rounded-md sm:rounded-lg bg-primary/10 text-base-content">
              <Icon v-if="field.icon" :icon="field.icon" class="size-4" aria-hidden="true" />
              <svg v-else class="size-4 sm:size-5" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7">
                <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/>
              </svg>
            </span>
            {{ $t(field.key) }}
          </dt>
          <dd class="font-semibold">{{ field.text }}</dd>
        </div>
      </dl>
      <OfficialWebsite :url="details.website" />
    </template>
    <div v-if="failed && !loading" role="alert" class="flex items-center flex-wrap gap-2 text-sm">
      {{ $t('common.couldntLoadTheData') }}
      <button type="button" class="btn btn-sm btn-outline" @click="load">{{ $t('common.tryAgain') }}</button>
    </div>
  </div>
</template>

<script setup>
import { computed, defineAsyncComponent, onBeforeUnmount, ref, watch } from 'vue';
import { useUserStore } from '../stores/user';
import AppModal from './AppModal.vue';
import { Icon } from '../services/localIcons';
import { formatLocale, t } from '../i18n';
import OfficialWebsite from './OfficialWebsite.vue';
import { useGamesApi } from '../services/gamesApi';

const props = defineProps({
  id: { type: [String, Number], required: true },
  wide: Boolean, active: Boolean, similar: Boolean, initial: Object,
});
const ApiGameDetails = defineAsyncComponent(() => import('../views/ApiGameDetails.vue'));
const selected = ref(null);
const api = useGamesApi();
const userStore = useUserStore();
const previewId = computed(() => String(selected.value?.id ?? ''));
const previewUrl = computed(() => userStore.isLoggedIn ? `/api-games/${previewId.value}` : `/shared?id=${previewId.value}`);
const details = ref(props.initial);
const games = ref(null);
const loading = ref(false);
const failed = ref(Boolean(props.initial?.display?.unavailable?.length));
const controller = new AbortController();
const duration = computed(() => details.value?.display?.time_to_beat);
const times = computed(() => {
  const format = new Intl.NumberFormat(formatLocale.value, { maximumFractionDigits: 1 });
  const result = [];
  for (const [field, key, icon] of [
    ['main_seconds', 'catalog.story', 'game-icons:open-book'],
    ['main_extra_seconds', 'catalog.extras', 'mdi:puzzle-outline'],
    ['completionist_seconds', 'catalog.complete', 'mdi:trophy-outline'],
  ]) {
    const seconds = duration.value?.[field];
    if (seconds > 0) result.push({ key, icon, hours: seconds < 180 ? '< ' + format.format(0.1) : format.format(seconds / 3600) });
  }
  return result;
});
const fields = computed(() => {
  const profile = details.value?.display?.profile;
  const names = items => items?.map(item => item?.name?.trim()).filter(Boolean).join(', ');
  return [
    { key: 'catalog.modes', icon: 'mdi:account-group', text: names(profile?.modes) },
    { key: 'catalog.perspectives', text: names(profile?.perspectives) },
    { key: 'catalog.themes', icon: 'game-icons:open-book', text: names(profile?.themes) },
    { key: 'catalog.type', icon: 'game-icons:gamepad', text: profile?.type },
    { key: 'catalog.developers', icon: 'mdi:strategy', text: names(details.value?.developers) },
    { key: 'catalog.engines', icon: 'mdi:cube-outline', text: names(profile?.engines) || t('catalog.noEngine') },
  ].filter(field => field.text);
});

async function loadArtwork(entries) {
  const ids = entries.filter(entry => !entry.background_image_additional).map(entry => entry.id);
  if (!ids.length) return;
  const metadata = await api.getGameMetadata(ids, { signal: controller.signal }).catch(() => null);
  if (!metadata || controller.signal.aborted) return;
  for (const entry of entries) {
    const info = metadata.get(String(entry.id));
    if (!info) continue;
    entry.gallery = info.screenshots;
    entry.background_image_additional = info.game.background_image_additional;
  }
}

async function load() {
  if (loading.value) return;
  loading.value = true;
  failed.value = false;
  const options = { signal: controller.signal };
  try {
    if (props.similar) {
      const data = await api.getSimilarGames(props.id, options);
      if (Array.isArray(data.results)) {
        games.value = data.results;
        loadArtwork(games.value);
      } else failed.value = true;
    } else {
      const data = await api.getGameProfile(props.id, options);
      if (String(data.id) !== String(props.id) || !data.display) failed.value = true;
      else {
        details.value = data;
        failed.value = Boolean(data.display.unavailable?.length);
      }
    }
  } catch {
    failed.value = true;
  } finally {
    loading.value = false;
  }
}
watch(() => props.active, active => {
  if (active && !games.value && !details.value && !failed.value) load();
}, { immediate: true });
onBeforeUnmount(() => controller.abort());
</script>

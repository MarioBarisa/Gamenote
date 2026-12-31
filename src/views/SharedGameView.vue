<template>
  <div class="shared-game-view min-h-screen bg-base-100 pb-12">
    <!-- Kompaktni banner bez gradijenta s logom -->
    <ShareGuestHeader v-if="!userStore.isLoggedIn" />

    <div v-if="error" class="text-center my-12">
      <div class="alert alert-error shadow-lg max-w-md mx-auto">
        <svg xmlns="http://www.w3.org/2000/svg" class="stroke-current shrink-0 h-6 w-6" fill="none" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M10 14l-2-2m0 0l-2-2m2 2l2-2m-2 2l-2 2m2-2l2 2" />
        </svg>
        <div>
          <h3 class="font-bold">{{ $t('common.error') }}</h3>
          <div class="text-sm">{{ error }}</div>
        </div>
      </div>
      <button v-if="error === $t('sharedGameView.couldntFetchGameInformation')" class="btn mt-4 mr-2" @click="loadSharedGame">{{ $t('common.tryAgain') }}</button>
      <router-link to="/" class="btn btn-primary mt-4">{{ $t('common.backToHome') }}</router-link>
    </div>

    <div v-else-if="isLoadingApi" class="max-w-7xl mx-auto px-4" aria-busy="true">
      <div class="skeleton min-h-[220px] sm:min-h-[300px] md:min-h-[350px] lg:min-h-[clamp(25rem,34vw,38rem)] mt-4 mb-6 w-full rounded-box" aria-hidden="true"></div>
      <LoadingCardGrid :layout="{ container: 'grid-cols-1 lg:grid-cols-[2fr_3fr]', gap: 'gap-4 lg:gap-6', cardBody: 'p-4' }" variant="panels" :label="$t('common.loadingGame')" />
    </div>

    <div v-else-if="apiGame" class="max-w-7xl mx-auto px-4">
      <!-- Hero -->
      <div class="hero min-h-[220px] sm:min-h-[300px] md:min-h-[350px] lg:min-h-[clamp(25rem,34vw,38rem)] mt-4 mb-6 rounded-box overflow-hidden relative shadow-xl"
           :style="`background-image: url('${apiGame.background_image || 'https://placehold.co/1200x400?text=No+Image'}'); background-position: center; background-size: cover;`">
        <img v-if="heroImage" :src="heroImage" alt="" class="absolute inset-0 w-full h-full object-cover lg:object-[50%_20%]" />
        <div class="hero-overlay relative bg-gradient-to-t from-black/80 to-transparent"></div>
        <div class="hero-content relative text-neutral-content w-full h-full flex flex-col justify-between items-start !p-4 sm:!p-8">
          <div class="mt-auto w-full lg:flex lg:items-end lg:gap-5">
            <div v-if="apiGame.background_image" class="hidden lg:block shrink-0">
              <img :src="apiGame.background_image" :alt="apiGame.name" class="w-40 xl:w-48 aspect-[5/7] object-cover rounded-lg shadow-xl ring-1 ring-white/20" />
            </div>
            <div class="min-w-0 flex-1">
              <h1 class="text-4xl sm:text-5xl md:text-6xl font-bold tracking-tight text-white drop-shadow-lg [overflow-wrap:anywhere]">{{ apiGame.name }}</h1>
            </div>
          </div>
        </div>
      </div>

      <!-- Main Content Grid -->
      <div class="grid grid-cols-1 lg:grid-cols-5 gap-4 lg:gap-6 items-start">

        <!-- Informacije -->
        <div class="card bg-base-200 shadow-xl lg:col-span-2">
          <div class="card-body p-3 sm:p-4 flex flex-col gap-3">


            <!-- Metacritic + ESRB -->
            <div v-if="apiGame.metacritic || apiGame.esrb_rating?.name" class="@container flex flex-wrap items-center justify-evenly gap-4 bg-base-300 rounded-box p-3 mb-1">
              <div v-if="apiGame.metacritic" class="flex items-center gap-2 @max-[19.5rem]:flex-col @max-[19.5rem]:text-center">
                <span class="flex items-center gap-1.5 text-sm opacity-70">
                  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor" class="w-4 h-4 shrink-0"><path stroke-linecap="round" stroke-linejoin="round" d="M3 13.125C3 12.504 3.504 12 4.125 12h2.25c.621 0 1.125.504 1.125 1.125v6.75C7.5 20.496 6.996 21 6.375 21h-2.25A1.125 1.125 0 0 1 3 19.875v-6.75ZM9.75 8.625c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125v11.25c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 0 1-1.125-1.125V8.625ZM16.5 4.125c0-.621.504-1.125 1.125-1.125h2.25C20.496 3 21 3.504 21 4.125v15.75c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 0 1-1.125-1.125V4.125Z" /></svg>
                  Metacritic
                </span>
                <div class="radial-progress font-bold text-lg"
                  :class="getMetacriticColorClass(apiGame.metacritic)"
                  :style="`--value:${apiGame.metacritic || 0}; --size:4.2rem; --thickness:0.4rem;`"
                  :aria-valuenow="apiGame.metacritic"
                  aria-label="Metacritic" role="progressbar">{{ apiGame.metacritic }}</div>
              </div>
              <div v-if="apiGame.esrb_rating?.name" class="flex items-center gap-2 @max-[19.5rem]:flex-col @max-[19.5rem]:text-center">
                <span class="flex items-center gap-1.5 text-sm opacity-70">
                  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor" class="w-4 h-4 shrink-0"><path stroke-linecap="round" stroke-linejoin="round" d="M9 12.75 11.25 15 15 9.75m-3-7.036A11.959 11.959 0 0 1 3.598 6 11.99 11.99 0 0 0 3 9.749c0 5.592 3.824 10.29 9 11.623 5.176-1.332 9-6.03 9-11.622 0-1.31-.21-2.571-.598-3.751h-.152c-3.196 0-6.1-1.248-8.25-3.285Z" /></svg>
                  ESRB
                </span>
                <img v-if="apiGame.esrb_rating.name === 'Mature'" src="https://www.esrb.org/wp-content/uploads/2019/05/M.svg" alt="Mature 17+" class="w-12 h-auto" />
                <img v-else-if="apiGame.esrb_rating.name === 'Everyone'" src="https://www.esrb.org/wp-content/uploads/2019/05/E.svg" alt="Everyone" class="w-12 h-auto" />
                <img v-else-if="apiGame.esrb_rating.name === 'Teen'" src="https://www.esrb.org/wp-content/uploads/2019/05/T.svg" alt="Teen" class="w-12 h-auto" />
                <img v-else-if="apiGame.esrb_rating.name === 'Everyone 10+'" src="https://www.esrb.org/wp-content/uploads/2019/05/E10plus.svg" alt="Everyone 10+" class="w-12 h-auto" />
                <img v-else-if="apiGame.esrb_rating.name === 'Adults Only'" src="https://www.esrb.org/wp-content/uploads/2019/05/AO.svg" alt="Adults Only 18+" class="w-12 h-auto" />
                <span v-else class="text-sm font-semibold">{{ apiGame.esrb_rating.name }}</span>
              </div>
            </div>

            <GameFacts :platforms="platformList" :genres="getGenres()" :publisher="getPublishers()" :released="formatDate(apiGame.released)" />

            <OfficialWebsite :url="apiGame.website" />

            <div class="flex gap-2 mt-4 pt-3 border-t border-base-300">
              <button @click="goToApp" class="btn btn-primary btn-sm flex-1 px-1">
                {{ $t('common.addToGamenote') }}
              </button>
            </div>
          </div>
        </div>

        <!-- Tabs: Informacije / Serija igara / Slike igre -->
        <div class="card bg-base-200 shadow-xl lg:col-span-3 self-stretch">
          <div class="card-body p-3 sm:p-4 flex flex-col">
            <div class="flex flex-col flex-1">
              <GameInfoTabs v-model="activeInfoTab" :field-id="fieldId" :screens="screenshots.length > 0" :series="gameSeries.length > 0" :additional="!!catalogId" :similar="!!catalogId" />

              <div class="p-3 sm:p-4 flex flex-col flex-1 gap-3 bg-base-300 rounded-box" :class="{ 'rounded-tl-none': activeInfoTab === 'info' }">
                <div v-if="catalogId" v-show="activeInfoTab === 'additional'" role="tabpanel" :id="fieldId + '-panel-additional'" :aria-labelledby="fieldId + '-tab-additional'">
                  <CatalogPanel :key="'additional-' + catalogId" :id="catalogId" :active="activeInfoTab === 'additional'" />
                </div>
                <div v-if="catalogId" v-show="activeInfoTab === 'similar'" role="tabpanel" :id="fieldId + '-panel-similar'" :aria-labelledby="fieldId + '-tab-similar'">
                  <CatalogPanel :key="'similar-' + catalogId" :id="catalogId" :active="activeInfoTab === 'similar'" similar />
                </div>
                <!-- Opis -->
                <div v-show="activeInfoTab === 'info'" class="flex flex-col gap-3 flex-1" role="tabpanel" :id="fieldId + '-panel-info'" :aria-labelledby="fieldId + '-tab-info'">
                  <CatalogDescription :text="apiGame.description_raw || apiGame.description" />
                </div>

                <!-- Serija igara -->
                <div v-show="activeInfoTab === 'series'" class="flex flex-col gap-3 flex-1" role="tabpanel" :id="fieldId + '-panel-series'" :aria-labelledby="fieldId + '-tab-series'">
                  <div class="grid grid-cols-1 gap-3">
                    <div v-if="previousGame" class="card card-side bg-base-200">
                      <figure class="w-16 sm:w-24 shrink-0 self-center ml-3 my-3">
                        <img :src="previousGame.background_image || '/game-placeholder.svg'" :alt="previousGame.name" class="rounded-lg w-full aspect-[2/3] object-contain" />
                      </figure>
                      <div class="card-body min-w-0 p-3 wrap-anywhere">
                        <h4 class="card-title text-sm">{{ previousGame.name }}</h4>
                        <p class="text-xs text-base-content/75">{{ $t('common.previousGame') }} {{ formatDate(previousGame.released) }}</p>
                        <div class="card-actions justify-end mt-2">
                          <router-link :to="`/shared?id=${previousGame.id}`" class="btn btn-sm btn-primary" @click="activeInfoTab = 'info'">{{ $t('common.view') }}</router-link>
                        </div>
                      </div>
                    </div>

                    <div v-if="nextGame" class="card card-side bg-base-200">
                      <figure class="w-16 sm:w-24 shrink-0 self-center ml-3 my-3">
                        <img :src="(nextGame.id === apiGame.id ? apiGame.background_image : nextGame.background_image) || '/game-placeholder.svg'" :alt="nextGame.name" class="rounded-lg w-full aspect-[2/3] object-contain" />
                      </figure>
                      <div class="card-body min-w-0 p-3 wrap-anywhere">
                        <h4 class="card-title text-sm">{{ nextGame.name }}</h4>
                        <p class="text-xs text-base-content/75">{{ $t('common.nextGame') }} {{ formatDate(nextGame.released) }}</p>
                        <div class="card-actions justify-end mt-2">
                          <router-link :to="`/shared?id=${nextGame.id}`" class="btn btn-sm btn-primary" @click="activeInfoTab = 'info'">{{ $t('common.view') }}</router-link>
                        </div>
                      </div>
                    </div>

                    <div v-if="!previousGame" class="text-base-content/75">
                      <div class="text-center">
                        <p class="text-sm text-base-content/75">{{ $t('common.noPreviousGameInThe') }}</p>
                      </div>
                    </div>

                    <div v-if="!nextGame" class="text-base-content/75">
                      <div class="text-center">
                        <p class="text-sm text-base-content/75">{{ $t('common.thisIsTheLatestGame') }}</p>
                      </div>
                    </div>
                  </div>

                  <div v-if="!previousGame && !nextGame && !isLatestGame && gameSeries.length > 1" class="mt-4">
                    <h4 class="text-md font-semibold mb-2">{{ $t('common.allGamesInTheSeries') }}</h4>
                    <div class="grid grid-cols-1 gap-3">
                      <div v-for="seriesGame in filteredSeriesGames" :key="seriesGame.id" class="card card-side bg-base-200">
                        <figure class="w-16 sm:w-24 shrink-0 self-center ml-3 my-3">
                          <img :src="seriesGame.background_image || '/game-placeholder.svg'" :alt="seriesGame.name" class="rounded-lg w-full aspect-[2/3] object-contain" />
                        </figure>
                        <div class="card-body min-w-0 p-3 wrap-anywhere">
                          <h4 class="card-title text-sm">{{ seriesGame.name }}</h4>
                          <p class="text-xs text-base-content/75">{{ formatDate(seriesGame.released) }}</p>
                          <div class="card-actions justify-end mt-2">
                            <router-link :to="`/shared?id=${seriesGame.id}`" class="btn btn-sm btn-primary" @click="activeInfoTab = 'info'">{{ $t('common.view') }}</router-link>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                <!-- Slike igre -->
                <div v-if="screenshots.length > 0" v-show="activeInfoTab === 'screens'" class="flex flex-col flex-1" role="tabpanel" :id="fieldId + '-panel-screens'" :aria-labelledby="fieldId + '-tab-screens'">
                  <div class="mb-2">
                    <span class="text-xs text-base-content/75">{{ (selectedScreenshotIndex ?? 0) + 1 }} / {{ screenshots.length }}</span>
                  </div>
                  <!-- Main carousel image -->
                  <div class="relative mx-auto w-fit max-w-[min(100%,42rem)]">
                    <button type="button" class="block max-w-full rounded-box overflow-hidden cursor-zoom-in focus-visible:-outline-offset-4" :aria-label="$t('publicLibrary.openScreenshot', [(selectedScreenshotIndex ?? 0) + 1])" @click="openScreenshotModal(selectedScreenshotIndex ?? 0)">
                      <img :src="screenshots[selectedScreenshotIndex ?? 0]?.image" :alt="`Screenshot ${(selectedScreenshotIndex ?? 0) + 1}`" class="block w-auto h-auto max-w-full max-h-[350px] object-contain hover:opacity-90 motion-safe:transition-opacity" />
                    </button>
                    <button
                      v-if="screenshots.length > 1"
                      type="button" :aria-label="$t('screenshotViewer.previousScreenshot')" @click="previousScreenshot"
                      class="absolute left-2 top-1/2 -translate-y-1/2 btn btn-circle btn-sm bg-black/50 text-white border-none hover:bg-black/70"
                    >❮</button>
                    <button
                      v-if="screenshots.length > 1"
                      type="button" :aria-label="$t('screenshotViewer.nextScreenshot')" @click="nextScreenshot"
                      class="absolute right-2 top-1/2 -translate-y-1/2 btn btn-circle btn-sm bg-black/50 text-white border-none hover:bg-black/70"
                    >❯</button>
                  </div>
                  <ScreenshotThumbnails class="mt-3" :images="screenshots" :selected-index="selectedScreenshotIndex ?? 0" @select="openScreenshotModal" />
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- Screenshot lightbox -->
      <AppModal v-if="selectedScreenshotIndex !== null" :label="$t('common.screenshotPreview')" @close="closeScreenshotModal">
        <ScreenshotViewer :images="screenshots" :selected-index="selectedScreenshotIndex" @select="openScreenshotModal" @close="closeScreenshotModal" />
      </AppModal>
    </div>
  </div>
</template>

<script>
import { formatLocale, t } from '../i18n/index.js';
import ScreenshotThumbnails from '../components/ScreenshotThumbnails.vue';
import ScreenshotViewer from '../components/ScreenshotViewer.vue';
import { useId } from 'vue';
import OfficialWebsite from '../components/OfficialWebsite.vue';
import CatalogPanel from '../components/CatalogPanel.vue';
import CatalogDescription from '../components/CatalogDescription.vue';
import GameInfoTabs from '../components/GameInfoTabs.vue';
import AppModal from '../components/AppModal.vue';
import { usePageTitle } from '../composables/usePageTitle';
import { ref, onMounted, computed } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useUserStore } from '../stores/user';
import { useGamesApi } from '../services/gamesApi';
import GameFacts from '../components/GameFacts.vue';
import ShareGuestHeader from '../components/ShareGuestHeader.vue';
import LoadingCardGrid from '../components/LoadingCardGrid.vue';

export default {
  name: 'SharedGameView',
  components: { GameFacts, OfficialWebsite, CatalogDescription, CatalogPanel, GameInfoTabs, ScreenshotThumbnails, ScreenshotViewer, AppModal, ShareGuestHeader, LoadingCardGrid },
  setup() {
    const fieldId = useId();
    const route = useRoute();
    const router = useRouter();
    const userStore = useUserStore();
    const gamesApi = useGamesApi();
    
    const sharedData = ref(null);
    const error = ref(null);
    const apiGame = ref(null);
    usePageTitle(() => String(apiGame.value?.id) === String(route.query.id || sharedData.value?.apiId) ? apiGame.value?.name : '');
    const catalogId = computed(() => /^[1-9]\d{0,9}$/.test(String(apiGame.value?.id)) ? apiGame.value.id : null);
    const heroImage = ref(null);
    const screenshots = ref([]);
    const gameSeries = ref([]);
    const isLoadingApi = ref(true);
    const selectedScreenshotIndex = ref(null);
    const activeInfoTab = ref('info');

    async function loadSharedGame() {
      error.value = null;
      isLoadingApi.value = true;
      try {
        const idParam = route.query.id;
        const dataParam = route.query.data;
        
        let apiIdToFetch = null;

        if (idParam) {
          apiIdToFetch = idParam;
          // Set a minimal sharedData object so redirectLoggedUser works properly
          sharedData.value = { apiId: idParam, isLibrary: false };
        } else if (dataParam) {
          // Decode base64
          const decodedString = decodeURIComponent(atob(dataParam));
          sharedData.value = JSON.parse(decodedString);
          apiIdToFetch = sharedData.value.apiId;
        } else {
          error.value = t('sharedGameView.theLinkIsMissingData');
          return;
        }

        // Redirect logged-in users immediately, before any slow API work
        await userStore.fetchUser();
        if (userStore.isLoggedIn) {
          redirectLoggedUser();
          return;
        }

        // Fetch extra API info only for guests
        if (apiIdToFetch) {
          try {
            const overview = await gamesApi.getGameOverview(apiIdToFetch);
            apiGame.value = overview.game;
            heroImage.value = overview.screenshots[0]?.image;
            screenshots.value = overview.screenshots.slice(1);

            try {
              const gameSeriesData = await gamesApi.getGameSeries(apiIdToFetch);
              gameSeries.value = gameSeriesData.results || [];
            } catch (seriesError) {
              console.warn('Game series data not available:', seriesError);
            }
            
          } catch(e) {
            console.error('Failed to load API data:', e);
            error.value = t('sharedGameView.couldntFetchGameInformation');
          }
        }
      } catch (err) {
        console.error('Error parsing shared data:', err);
        error.value = t('sharedGameView.theLinkIsInvalidOr');
      } finally {
        isLoadingApi.value = false;
      }
    }
    onMounted(loadSharedGame);

    const getGenres = () => {
      if (!apiGame.value?.genres) return 'N/A';
      return apiGame.value.genres.map(g => g.name).join(', ');
    };
    
    const getPublishers = () => {
      if (!apiGame.value?.publishers) return 'N/A';
      return apiGame.value.publishers.map(p => p.name).join(', ');
    };

    const platformList = computed(() => {
      if (!apiGame.value?.platforms) return [];
      return apiGame.value.platforms.map(p => p?.platform?.name || p?.name);
    });
    
    const formatDate = (dateString) => {
      if (!dateString) return 'N/A';
      return new Date(dateString).toLocaleDateString(formatLocale.value);
    };

    const getMetacriticColorClass = (score) => {
      if (!score) return 'text-gray-400 border-gray-300';
      
      if (score >= 90) return 'text-green-700 [--size:7rem] [--thickness:0.6rem] bg-base-200 border-green-900';
      if (score >= 80) return 'text-green-600 [--size:7rem] [--thickness:0.6rem] bg-base-200 border-green-700';
      if (score >= 70) return 'text-green-500 [--size:7rem] [--thickness:0.6rem] bg-base-200 border-green-500';
      if (score >= 60) return 'text-yellow-500 [--size:7rem] [--thickness:0.6rem] bg-base-200 border-yellow-500';
      if (score >= 50) return 'text-yellow-600 [--size:7rem] [--thickness:0.6rem] bg-base-200 border-yellow-600';
      if (score >= 40) return 'text-orange-500 [--size:7rem] [--thickness:0.6rem] bg-base-200 border-orange-500';
      
      return 'text-red-500 [--size:7rem] [--thickness:0.8rem] bg-base-200 border-red-500';
    };

    const redirectLoggedUser = () => {
        if (!sharedData.value) return;
        
        if (sharedData.value.isLibrary && sharedData.value.id) {
            if(sharedData.value.apiId) {
                router.replace(`/api-games/${sharedData.value.apiId}`);
            } else {
                router.replace('/library');
            }
        } else if (sharedData.value.apiId) {
            router.replace(`/api-games/${sharedData.value.apiId}`);
        }
    };

    const goToApp = () => {
      if (userStore.isLoggedIn) {
        redirectLoggedUser();
      } else {
        const id = sharedData.value?.apiId;
        const query = /^\d+$/.test(String(id)) ? { redirect: '/api-games/' + id } : {};
        router.push({ path: '/register', query });
      }
    };

    // Series logic copied from ApiGameDetails
    const previousGame = computed(() => {
      if (!apiGame.value || gameSeries.value.length === 0) return null;
      
      const otherGames = gameSeries.value.filter(seriesGame => 
        seriesGame.id !== apiGame.value.id && 
        seriesGame.released && 
        apiGame.value.released
      );
      
      if (otherGames.length === 0) return null;

      const sortedSeries = otherGames.sort((a, b) => new Date(a.released) - new Date(b.released));
      const currentGameDate = new Date(apiGame.value.released);

      let prev = null;
      for (const seriesGame of sortedSeries) {
        const seriesGameDate = new Date(seriesGame.released);
        if (seriesGameDate < currentGameDate) {
          prev = seriesGame;
        } else {
          break;
        }
      }
      return prev;
    });
    
    const nextGame = computed(() => {
      if (!apiGame.value || gameSeries.value.length === 0) return null;

      const otherGames = gameSeries.value.filter(seriesGame => 
        seriesGame.id !== apiGame.value.id && 
        seriesGame.released && 
        apiGame.value.released
      );
      
      if (otherGames.length === 0) return null;

      const sortedSeries = otherGames.sort((a, b) => new Date(a.released) - new Date(b.released));
      const currentGameDate = new Date(apiGame.value.released);

      for (const seriesGame of sortedSeries) {
        const seriesGameDate = new Date(seriesGame.released);
        if (seriesGameDate > currentGameDate) {
          return seriesGame;
        }
      }
      return null;
    });

    const filteredSeriesGames = computed(() => {
      if (!apiGame.value) return [];
      return gameSeries.value.filter(seriesGame => seriesGame.id !== apiGame.value.id);
    });

    const isLatestGame = computed(() => {
      if (!apiGame.value || gameSeries.value.length === 0) return false;
      
      const gamesWithDates = gameSeries.value.filter(seriesGame => 
        seriesGame.released && apiGame.value.released
      );
      
      if (gamesWithDates.length === 0) return false;
      
      const sortedSeries = gamesWithDates.sort((a, b) => new Date(b.released) - new Date(a.released));
      return sortedSeries[0].id === apiGame.value.id;
    });

    const openScreenshotModal = (index) => {
      selectedScreenshotIndex.value = index;
    };
    
    const closeScreenshotModal = () => {
      selectedScreenshotIndex.value = null;
    };
    
    const previousScreenshot = () => {
      if (selectedScreenshotIndex.value > 0) {
        selectedScreenshotIndex.value--;
      } else if (screenshots.value.length > 0) {
        selectedScreenshotIndex.value = screenshots.value.length - 1;
      }
    };
    
    const nextScreenshot = () => {
      if (screenshots.value.length === 0) return;
      if (selectedScreenshotIndex.value < screenshots.value.length - 1) {
        selectedScreenshotIndex.value++;
      } else {
        selectedScreenshotIndex.value = 0;
      }
    };

    return { fieldId,
      userStore,
      sharedData,
      loadSharedGame, error,
      apiGame,
      catalogId, heroImage, screenshots,
      gameSeries,
      isLoadingApi,
      selectedScreenshotIndex,
      activeInfoTab,
      platformList,
      goToApp,
      getGenres,
      getPublishers,
      formatDate,
      getMetacriticColorClass,
      previousGame,
      nextGame,
      filteredSeriesGames,
      isLatestGame,
      openScreenshotModal,
      closeScreenshotModal,
      previousScreenshot,
      nextScreenshot
    };
  }
}
</script>

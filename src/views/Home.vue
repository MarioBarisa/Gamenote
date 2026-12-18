<template>
  <div v-if="libraryError" role="alert" class="alert alert-error mb-4">{{ libraryError }} <button class="btn btn-sm" @click="fetchUserGames">{{ $t('common.tryAgain') }}</button></div>
  <div class="home">
    <div v-if="userStore.authError && !userStore.isLoggedIn" role="alert" class="alert m-4 w-auto">
      <span>{{ $t('home.signInCouldntBeVerified') }}</span>
      <button class="btn btn-sm" @click="userStore.initializeAuth().catch(() => {})">{{ $t('common.tryAgain') }}</button>
    </div>
    <LandingView v-if="!userStore.isLoggedIn" />

    <template v-if="userStore.authReady && userStore.isLoggedIn">
      <RecapEntry banner />
      <section v-if="themeStore.showNewsWidget"
        class="hero py-8 sm:py-12 bg-base-300 rounded-box mb-6 sm:mb-10">
        <gameN />
      </section>

      <div class="grid grid-cols-3 gap-2 mb-6">
        <router-link to="/library?filter=all" class="stat bg-base-200 rounded-box shadow hover:bg-base-300 transition-colors cursor-pointer p-3 sm:p-4">
          <div class="stat-title text-xs sm:text-sm">{{ $t('common.totalGames') }}</div>
          <div class="stat-value text-secondary text-xl sm:text-2xl lg:text-3xl">{{ totalGames }}</div>
          <div class="stat-desc text-xs mt-1">{{ $t('common.inCollection') }}</div>
        </router-link>
        <router-link to="/stats" class="stat bg-base-200 rounded-box shadow hover:bg-base-300 transition-colors cursor-pointer p-3 sm:p-4">
          <div class="stat-title text-xs sm:text-sm">{{ $t('common.playtime') }}</div>
          <div class="stat-value text-accent text-xl sm:text-2xl lg:text-3xl">{{ totalHours }}</div>
          <div class="stat-desc text-xs mt-1">{{ $t('common.totalHours') }}</div>
        </router-link>
        <router-link to="/library?filter=completed" class="stat bg-base-200 rounded-box shadow hover:bg-base-300 transition-colors cursor-pointer p-3 sm:p-4">
          <div class="stat-title text-xs sm:text-sm">{{ GAME_STATUS_MAP.completed.label }}</div>
          <div class="stat-value text-success text-xl sm:text-2xl lg:text-3xl">{{ completedGames }}</div>
          <div class="stat-desc text-xs mt-1">{{ $t('home.completedGames') }}</div>
        </router-link>
      </div>

      <section class="mb-8 sm:mb-12">
        <div class="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-4 sm:mb-6 gap-2">
          <h2 class="text-2xl sm:text-3xl font-bold">{{ $t('home.currentlyPlaying') }}</h2>
          <router-link v-if="currentlyPlaying.length > 0" to="/library?filter=playing" class="btn btn-sm btn-ghost">{{ $t('home.showAll') }}</router-link>
        </div>

        <div v-if="userGamesLoading" :class="['grid', cardSizeStore.getSizeConfig(cardSizeStore.cardSize).container, cardSizeStore.getSizeConfig(cardSizeStore.cardSize).gap]">
          <div v-for="n in 3" :key="n" class="card bg-base-200 shadow-xl h-full overflow-hidden">
            <div :class="`skeleton w-full ${cardSizeStore.getSizeConfig(cardSizeStore.cardSize).poster}`"></div>
            <div :class="`card-body ${cardSizeStore.getSizeConfig(cardSizeStore.cardSize).cardBody} gap-2`">
              <div class="skeleton h-4 w-3/4"></div>
              <div class="skeleton h-5 w-1/2"></div>
              <div class="skeleton h-4 w-2/3"></div>
              <div class="skeleton h-4 w-full"></div>
              <div class="skeleton h-2 w-full"></div>
            </div>
          </div>
        </div>

        <div v-else-if="!totalGames && !libraryError" class="card bg-base-200 p-6 items-center gap-4 text-center">
          <h3 class="font-bold text-lg">{{ $t('ux.first') }}</h3>
          <div class="flex flex-wrap justify-center gap-2">
            <router-link class="btn btn-primary" to="/add-game">{{ $t('common.addToGamenote') }}</router-link>
            <router-link class="btn btn-outline" to="/importers">{{ $t('ux.chooseSource') }} · Steam / PSN</router-link>
          </div>
        </div>
        <div v-else-if="!libraryError && currentlyPlaying.length === 0" class="alert alert-info flex flex-wrap">
          <span>{{ $t('home.youArentPlayingAnyGames') }}</span>
          <router-link class="btn btn-sm" to="/library?filter=backlog">{{ $t('ux.backlog') }}</router-link>
          <router-link class="btn btn-sm" to="/add-game">{{ $t('common.searchGamesLabel') }}</router-link>
        </div>
        <div v-else>
          <div :class="['grid', cardSizeStore.getSizeConfig(cardSizeStore.cardSize).container, cardSizeStore.getSizeConfig(cardSizeStore.cardSize).gap]">
            <div v-for="game in currentlyPlaying.slice(0, 5)" :key="game.id" class="relative cursor-pointer">
              <GameCard :game="game" :to="`/game/${game.id}`" />
            </div>
          </div>
        </div>
      </section>

      <section v-if="todaysPick" class="mb-8 sm:mb-12">
        <h2 class="text-2xl sm:text-3xl font-bold mb-4 sm:mb-6 flex items-center gap-3">
          <svg xmlns="http://www.w3.org/2000/svg" class="h-8 w-8 text-secondary" viewBox="0 0 20 20" fill="currentColor">
            <path fill-rule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm1-12a1 1 0 10-2 0v4a1 1 0 00.293.707l2.828 2.829a1 1 0 101.415-1.415L11 9.586V6z" clip-rule="evenodd" />
          </svg>
          {{ $t('home.keepPlaying') }}
        </h2>
        <div class="card bg-base-200 shadow-xl overflow-hidden relative" :style="heroImage ? `background-image: url(${heroImage}); background-position: center; background-size: cover;` : ''">
          <div v-if="heroImage" class="absolute inset-0 bg-gradient-to-r from-base-100 via-base-100/95 to-base-100/40"></div>
          <div class="card-body relative z-10 sm:flex-row items-center gap-6 p-6 sm:p-8">
            <figure v-if="!todaysPick.image_url" class="w-24 h-32 flex-none bg-base-300 rounded-lg flex items-center justify-center">
              <span class="opacity-50">{{ $t('home.noImage') }}</span>
            </figure>
            <figure v-else class="w-32 h-44 sm:w-40 sm:h-56 flex-none shadow-2xl rounded-lg overflow-hidden hidden sm:block">
              <img :src="todaysPick.image_url" :alt="todaysPick.title" class="w-full h-full object-cover" />
            </figure>
            <div class="flex-grow text-center sm:text-left">
              <div class="badge badge-secondary mb-3 shadow-sm border-none font-bold uppercase tracking-wider text-xs p-3">{{ $t('home.todaysPick') }}</div>
              <h3 @click="navigateToUserGame(todaysPick.id)" class="cursor-pointer hover:text-secondary transition-colors text-3xl sm:text-4xl lg:text-5xl font-extrabold mb-3 text-base-content drop-shadow-md">{{ todaysPick.title }}</h3>
              <p class="opacity-80 text-sm sm:text-base max-w-xl mb-6 font-medium">{{ todaysPick.platform }} • {{ todaysPick._statusLabel }}</p>
              <div class="card-actions justify-center sm:justify-start">
                <button @click="navigateToUserGame(todaysPick.id)" class="btn btn-primary shadow-xl hover:scale-105 transition-transform text-white">
                  <svg xmlns="http://www.w3.org/2000/svg" class="h-6 w-6 mr-1" viewBox="0 0 20 20" fill="currentColor">
                    <path fill-rule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM9.555 7.168A1 1 0 008 8v4a1 1 0 001.555.832l3-2a1 1 0 000-1.664l-3-2z" clip-rule="evenodd" />
                  </svg>
                  {{ $t('home.playToday') }}
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>
    </template>
  </div>
</template>

<script>
import { formatLocale, t } from '../i18n/index.js';
import { GAME_STATUS_MAP } from '../constants/gameStatus';
import { fetchUserRows } from '../services/libraryData';
import { ref, computed, onMounted, watch, defineAsyncComponent } from 'vue';
import { useRouter } from 'vue-router';
import { supabase } from '../supabase';
import { useUserStore } from '../stores/user';
import { useCardSizeStore } from '../stores/cardSize';
import { useThemeStore } from '../stores/theme';
import GameCard from '../components/GameCard.vue';
import LandingView from './LandingView.vue';

export default {
  components: {
    GameCard,
    gameN: defineAsyncComponent(() => import('../components/gameN.vue')),
    LandingView,
    RecapEntry: defineAsyncComponent(() => import('../components/RecapEntry.vue'))
  },
  setup() {
    const userStore = useUserStore();
    const cardSizeStore = useCardSizeStore();
    const router = useRouter();
    const themeStore = useThemeStore();

    const userGamesLoading = ref(true);
    const currentlyPlaying = ref([]);
    const todaysPick = ref(null);
    const heroImage = computed(() => {
      const pick = todaysPick.value;
      if (!pick) return null;
      try {
        const screenshots = JSON.parse(pick.screenshot_urls || '[]');
        if (Array.isArray(screenshots) && screenshots.length > 0) return screenshots[0];
      } catch (e) {
        return null;
      }
      return pick.image_url || null;
    });
    const totalGames = ref(0);
    const completedGames = ref(0);
    const totalHours = ref(0);

    const libraryError = ref('');
    const fetchUserGames = async () => {
      libraryError.value = '';
      if (!userStore.isLoggedIn || !userStore.user) {
        return;
      }

      try {
        const userId = userStore.user.id;

        const allGames = await fetchUserRows(supabase, 'games', userId, { order: 'updated_at', ascending: false });

        if (userId !== userStore.user?.id) return;
        if (allGames) {
          currentlyPlaying.value = allGames.filter(g => g.status === 'playing');

          const pickCandidates = allGames.filter(g => g.status === 'backlog' || g.status === 'paused');
          if (pickCandidates.length > 0) {
            const randomIndex = Math.floor(Math.random() * pickCandidates.length);
            const picked = pickCandidates[randomIndex];
            todaysPick.value = {
              ...picked,
              _statusLabel: GAME_STATUS_MAP[picked.status]?.label
            };
          } else {
            todaysPick.value = null;
          }

          totalGames.value = allGames.length;
          completedGames.value = allGames.filter(g => g.status === 'completed').length;
          totalHours.value = allGames.reduce((sum, g) => sum + (Number(g.play_time) || 0), 0);
        }
      } catch (error) {
        libraryError.value = error.message || t('home.theLibraryCouldntBeLoaded');
      } finally {
        userGamesLoading.value = false;
      }
    };

    const navigateToUserGame = (id) => {
      router.push(`/game/${id}`);
    };

    const navigateToApiGame = (id) => {
      router.push(`/api-games/${id}`);
    };

    const formatDate = (dateString) => {
      if (!dateString) return t('common.unknownDate');
      return new Date(dateString).toLocaleDateString(formatLocale.value);
    };

    let loaded = false;
    const loadUserData = async () => {
      if (!userStore.isLoggedIn || loaded) return;
      loaded = true;
      await fetchUserGames();
    };

    onMounted(loadUserData);
    watch(() => userStore.user?.id, () => {
      loaded = false;
      currentlyPlaying.value = [];
      todaysPick.value = null;
      totalGames.value = 0;
      completedGames.value = 0;
      totalHours.value = 0;
      loadUserData();
    });

    return { libraryError, fetchUserGames,
      userStore,
      GAME_STATUS_MAP,
      cardSizeStore,
      userGamesLoading,
      currentlyPlaying,
      todaysPick,
      heroImage,
      totalGames,
      completedGames,
      totalHours,
      navigateToUserGame,
      navigateToApiGame,
      formatDate,
      themeStore
    };
  }
};
</script>

<template>
  <div class="max-w-6xl mx-auto space-y-8 sm:space-y-12">
    <!-- UI Postavke Header -->
    <div>
      <h1 class="text-3xl font-bold mb-2">{{ $t('common.uiSettings') }}</h1>
      <p class="text-base opacity-70">{{ $t('themeSettings.makeTheAppLookThe') }}</p>
    </div>

    <div class="card bg-base-200">
      <div class="card-body">
        <LanguageSwitcher />
        <label class="mt-3 flex cursor-pointer items-center justify-between gap-4 border-t border-base-content/10 pt-4">
          <span>
            <span class="block text-lg font-semibold">{{ $t('themeSettings.animations') }}</span>
            <span class="block text-sm text-base-content/75">{{ $t('themeSettings.animationsHint') }}</span>
          </span>
          <input type="checkbox" class="toggle toggle-primary shrink-0" v-model="themeStore.animationsEnabled"
            :aria-label="$t('themeSettings.animations')" />
        </label>
        <label class="mt-2 flex cursor-pointer items-center justify-between gap-4 border-t border-base-content/10 pt-4">
          <span>
            <span class="block text-lg font-semibold">{{ $t('themeSettings.statusAnimations') }}</span>
            <span class="block text-sm text-base-content/75">{{ $t('themeSettings.statusAnimationsHint') }}</span>
          </span>
          <input type="checkbox" class="toggle toggle-primary shrink-0" v-model="themeStore.statusAnimationsEnabled"
            :aria-label="$t('themeSettings.statusAnimations')" />
        </label>
      </div>
    </div>

    <!-- Početna stranica - NewsShuffle -->
    <div>
      <h2 class="text-2xl font-bold mb-4">{{ $t('themeSettings.homePage') }}</h2>
      <div class="card bg-base-200">
        <div class="card-body flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h3 class="card-title text-lg">{{ $t('common.gamingNews') }}</h3>
            <p class="text-sm opacity-70">
              {{ $t('themeSettings.showNewsshuffleGamingNewsOn') }}
            </p>
          </div>
          <label class="flex items-center gap-3 cursor-pointer">
            <span class="text-sm">{{ $t('themeSettings.show') }}</span>
            <input type="checkbox" class="toggle toggle-primary" v-model="themeStore.showNewsWidget" />
          </label>
        </div>
      </div>
    </div>

    <!-- TCG način -->
    <div>
      <h2 class="text-2xl font-bold mb-4">{{ $t('themeSettings.tcgMode') }}</h2>
      <div class="card bg-base-200">
        <div class="card-body flex flex-col gap-4">
          <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <h3 class="card-title text-lg">{{ $t('themeSettings.tcgMode') }}</h3>
              <p class="text-sm opacity-70">
                {{ $t('themeSettings.adds3dTiltAndA') }}
              </p>
            </div>
            <label class="flex items-center gap-3 cursor-pointer shrink-0">
              <span class="text-sm">{{ $t('themeSettings.enable') }}</span>
              <input
                type="checkbox"
                class="toggle toggle-primary"
                :checked="themeStore.tcgMode"
                @change="onTcgToggle($event)"
              />
            </label>
          </div>
          <div class="flex flex-wrap items-center gap-x-1 gap-y-0.5 text-xs opacity-60">
            <span>{{ $t('themeSettings.thisModeUsesCodeFrom') }}</span>
            <a
              class="link link-hover inline-flex items-center gap-0.5 font-medium"
              href="https://github.com/simeydotme/hover-tilt"
              target="_blank"
              rel="noopener"
            >
              Hover Tilt
              <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" class="w-3 h-3" aria-hidden="true">
                <path d="M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12"/>
              </svg>
            </a>.
            <span>{{ $t('common.thanksTo') }}</span>
            <a class="link link-hover font-medium" href="https://github.com/simeydotme" target="_blank" rel="noopener">Simeydotme</a>
            <span>{{ $t('common.forTheImplementation') }}</span>
          </div>
        </div>
      </div>
    </div>


    <!-- Veličina Kartica Sekcija -->
    <div>
      <h2 class="text-2xl font-bold mb-4">{{ $t('themeSettings.cardSize') }}</h2>
      <p class="text-base opacity-70 mb-4">{{ $t('themeSettings.chooseHowYouWantTo') }}</p>

      <div class="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-6">
        <!-- Small Size -->
        <div class="card relative bg-base-200 cursor-pointer transition-all duration-300 border-2 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-primary"
          :class="cardSizeStore.cardSize === 'small' ? 'border-primary' : 'border-transparent'"
          >
          <input type="radio" name="card-size" class="absolute inset-0 z-10 w-full h-full opacity-0 cursor-pointer" :aria-label="$t('themeSettings.smallCardSize')" :checked="cardSizeStore.cardSize === 'small'" @change="cardSizeStore.saveCardSize('small')" />
          <div class="card-body">
            <h3 class="card-title text-lg">{{ $t('themeSettings.small') }}</h3>
            <p class="text-sm opacity-70">{{ $t('themeSettings.moreGamesOnScreenA') }}</p>

            <div class="mt-4 space-y-2">
              <div class="grid grid-cols-4 gap-1">
                <div v-for="i in 8" :key="i" class="bg-base-300 rounded h-12 sm:h-14"></div>
              </div>
            </div>

            <div class="mt-4 text-xs opacity-70 space-y-1">
              <p><strong>{{ $t('themeSettings.mobile') }}</strong> {{ $t('themeSettings.value2CardsPerRow') }}</p>
              <p><strong>{{ $t('themeSettings.desktop') }}</strong> {{ $t('themeSettings.value67CardsPer') }}</p>
            </div>

            <div v-if="cardSizeStore.cardSize === 'small'" class="mt-4">
              <span class="badge badge-primary">{{ $t('themeSettings.currentlyActive') }}</span>
            </div>
            <span v-else class="btn btn-sm btn-primary mt-4 w-full">
              {{ $t('themeSettings.useThisSize') }}
            </span>
          </div>
        </div>

        <!-- Medium Size -->
        <div class="card relative bg-base-200 cursor-pointer transition-all duration-300 border-2 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-primary"
          :class="cardSizeStore.cardSize === 'medium' ? 'border-primary' : 'border-transparent'"
          >
          <input type="radio" name="card-size" class="absolute inset-0 z-10 w-full h-full opacity-0 cursor-pointer" :aria-label="$t('themeSettings.mediumCardSize')" :checked="cardSizeStore.cardSize === 'medium'" @change="cardSizeStore.saveCardSize('medium')" />
          <div class="card-body">
            <h3 class="card-title text-lg">{{ $t('themeSettings.medium') }}</h3>
            <p class="text-sm opacity-70">{{ $t('themeSettings.aBalanceOfSizeAnd') }}</p>

            <div class="mt-4 space-y-2">
              <div class="grid grid-cols-3 gap-1.5">
                <div v-for="i in 6" :key="i" class="bg-base-300 rounded h-16 sm:h-20"></div>
              </div>
            </div>

            <div class="mt-4 text-xs opacity-70 space-y-1">
              <p><strong>{{ $t('themeSettings.mobile') }}</strong> {{ $t('themeSettings.value2CardsPerRowLabel') }}</p>
              <p><strong>{{ $t('themeSettings.desktop') }}</strong> {{ $t('themeSettings.value56CardsPer') }}</p>
            </div>

            <div v-if="cardSizeStore.cardSize === 'medium'" class="mt-4">
              <span class="badge badge-primary">{{ $t('themeSettings.currentlyActive') }}</span>
            </div>
            <span v-else class="btn btn-sm btn-primary mt-4 w-full">
              {{ $t('themeSettings.useThisSize') }}
            </span>
          </div>
        </div>

        <!-- Large Size -->
        <div class="card relative bg-base-200 cursor-pointer transition-all duration-300 border-2 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-primary"
          :class="cardSizeStore.cardSize === 'large' ? 'border-primary' : 'border-transparent'"
          >
          <input type="radio" name="card-size" class="absolute inset-0 z-10 w-full h-full opacity-0 cursor-pointer" :aria-label="$t('themeSettings.largeCardSize')" :checked="cardSizeStore.cardSize === 'large'" @change="cardSizeStore.saveCardSize('large')" />
          <div class="card-body">
            <h3 class="card-title text-lg">{{ $t('themeSettings.large') }}</h3>
            <p class="text-sm opacity-70">{{ $t('themeSettings.aLargeCardWithPlenty') }}</p>

            <div class="mt-4 space-y-2">
              <div class="grid grid-cols-2 gap-2">
                <div v-for="i in 4" :key="i" class="bg-base-300 rounded h-20 sm:h-24"></div>
              </div>
            </div>

            <div class="mt-4 text-xs opacity-70 space-y-1">
              <p><strong>{{ $t('themeSettings.mobile') }}</strong> {{ $t('themeSettings.value1CardPerRow') }}</p>
              <p><strong>{{ $t('themeSettings.desktop') }}</strong> {{ $t('themeSettings.value34CardsPer') }}</p>
            </div>

            <div v-if="cardSizeStore.cardSize === 'large'" class="mt-4">
              <span class="badge badge-primary">{{ $t('themeSettings.currentlyActive') }}</span>
            </div>
            <span v-else class="btn btn-sm btn-primary mt-4 w-full">
              {{ $t('themeSettings.useThisSize') }}
            </span>
          </div>
        </div>
      </div>
    </div>

    <!-- Teme Sekcija -->
    <div>
      <h2 class="text-2xl font-bold mb-4">{{ $t('themeSettings.availableThemes') }}</h2>
      <div class="flex flex-wrap gap-2 mb-4">
        <input type="search" v-model="search" class="input grow" :placeholder="$t('ux.findTheme')" :aria-label="$t('ux.findTheme')" />
        <select v-model="mode" class="select w-auto" :aria-label="$t('ux.filterThemes')">
          <option v-for="name in ['all', 'light', 'dark', 'favorite', 'recent']" :key="name" :value="name">{{ $t(`ux.${name}`) }}</option>
        </select>
        <button class="btn btn-outline" @click="resetLook">{{ $t('ux.defaultLook') }}</button>
      </div>
      <details class="mb-5">
        <summary class="cursor-pointer font-semibold">{{ $t('ux.preview') }}</summary>
        <div class="mx-auto mt-3 max-w-full" :style="{ width: previewWidth }">
          <GameCard :game="{ title: 'Gamenote', platform: 'PC', status: 'playing', rating: 5, play_time: 12.5 }" />
        </div>
      </details>
      <p v-if="!themes.length" role="status">{{ $t('ux.noResults') }}</p>
      <div class="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
        <div v-for="theme in themes" :key="theme.name" class="rounded-lg">
          <div :data-theme="theme.name"
            class="card relative has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-primary cursor-pointer hover:scale-105 transition-all duration-300 border-2 bg-base-100 shadow-md overflow-hidden"
            :class="{
              'border-primary shadow-xl scale-105 ring-2 ring-primary': themeStore.currentTheme === theme.name,
              'border-base-300 hover:border-primary': themeStore.currentTheme !== theme.name
            }">
            <button class="btn btn-ghost btn-sm btn-circle absolute top-2 right-1 z-20 text-base-content text-lg"
              :aria-label="$t('ux.star', [theme.label])" :aria-pressed="favorites.includes(theme.name)" @click="toggleFavorite(theme.name)">
              {{ favorites.includes(theme.name) ? '★' : '☆' }}
            </button>
            <input type="radio" name="ui-theme" class="absolute inset-0 z-10 w-full h-full opacity-0 cursor-pointer" :aria-label="theme.label" :checked="themeStore.currentTheme === theme.name" @change="switchTheme(theme.name)" />
            <div class="card-body p-4 pointer-events-none">
              <div class="font-bold text-sm mb-3 pr-6 break-words text-base-content">{{ theme.label }}</div>

              <div class="flex gap-1 mb-2">
                <div class="bg-primary rounded flex-1 h-8"></div>
                <div class="bg-secondary rounded flex-1 h-8"></div>
                <div class="bg-accent rounded flex-1 h-8"></div>
              </div>

              <div class="grid grid-cols-4 gap-1 mb-2">
                <div
                  class="bg-success rounded h-6 flex items-center justify-center text-xs text-success-content font-bold">
                  OK</div>
                <div
                  class="bg-warning rounded h-6 flex items-center justify-center text-xs text-warning-content font-bold">
                  !</div>
                <div class="bg-error rounded h-6 flex items-center justify-center text-xs text-error-content font-bold">
                  X</div>
                <div class="bg-info rounded h-6 flex items-center justify-center text-xs text-info-content font-bold">i
                </div>
              </div>

              <div class="bg-base-200 rounded p-2 mb-2">
                <div class="bg-base-300 rounded p-1 text-xs text-base-content text-center">
                  {{ $t('themeSettings.background') }}
                </div>
              </div>

              <div class="flex gap-1">
                <span class="btn btn-primary btn-xs flex-1">{{ $t('themeSettings.primary') }}</span>
                <span class="btn btn-ghost btn-xs flex-1">{{ $t('themeSettings.regular') }}</span>
              </div>

              <div v-if="themeStore.currentTheme === theme.name" class="mt-2 badge badge-primary badge-sm w-full">
                {{ $t('themeSettings.selected') }}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <div class="alert">
      <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" class="stroke-info shrink-0 w-6 h-6">
        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2"
          d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"></path>
      </svg>
      <div>
        <span><strong>{{ $t('themeSettings.tip') }}</strong> {{ $t('themeSettings.allYourSettingsAreSaved') }}</span>
        <div class="text-xs opacity-75 mt-1">{{ $t('themeSettings.yourThemeAndCardSize') }}
        </div>
      </div>
    </div>

    <TcgConfirmation ref="tcgConfirmation" />
  </div>
</template>

<script setup>
import LanguageSwitcher from '../components/LanguageSwitcher.vue';
import { t } from '../i18n/index.js';
import GameCard from '../components/GameCard.vue';
import { ref, computed, watch } from 'vue';
import TcgConfirmation from '../components/TcgConfirmation.vue';
import { useThemeStore } from '../stores/theme';
import { useCardSizeStore } from '../stores/cardSize';

const themeStore = useThemeStore();
const cardSizeStore = useCardSizeStore();

const tcgConfirmation = ref(null);
async function onTcgToggle(event) {
  const enabled = event.target.checked;
  event.target.checked = themeStore.tcgMode;
  if (enabled && !await tcgConfirmation.value.requestEnable()) return;
  themeStore.setTcgMode(enabled);
}

const getCurrentThemeLabel = () => {
  const theme = themeStore.availableThemes.find(t => t.name === themeStore.currentTheme);
  return theme ? theme.label : t('themeSettings.unknownTheme');
};

const getCurrentThemeDescription = () => {
  const theme = themeStore.availableThemes.find(t => t.name === themeStore.currentTheme);
  return theme ? theme.description : t('themeSettings.noDescription');
};

const mode = ref('all');
const search = ref('');
const favorites = ref(readList('favorites'));
let recent = readList('recent');
const recentOrder = ref(recent);
const initialTheme = themeStore.currentTheme;
// Ne pomiči fokusirani radio gumb.
watch(mode, value => {
  if (value === 'recent') recentOrder.value = recent;
});
const previewWidth = computed(() => ({ small: '10rem', medium: '13rem', large: '17rem' })[cardSizeStore.cardSize]);
const dark = new Set(['sunset', 'dim', 'night', 'dark', 'luxury', 'halloween', 'aqua', 'abyss',
  'coffee', 'business', 'dracula', 'forest', 'synthwave', 'black']);
const themes = computed(() => {
  const list = themeStore.availableThemes.filter(theme => {
    if (!theme.label.toLowerCase().includes(search.value.trim().toLowerCase())) return false;
    if (mode.value === 'favorite') return favorites.value.includes(theme.name);
    if (mode.value === 'recent') return recentOrder.value.includes(theme.name);
    if (mode.value === 'all') return true;
    return dark.has(theme.name) === (mode.value === 'dark');
  });
  if (mode.value === 'recent') return list.sort((a, b) => recentOrder.value.indexOf(a.name) - recentOrder.value.indexOf(b.name));
  return list.sort((a, b) => Number(b.name === initialTheme) - Number(a.name === initialTheme));
});

function readList(key) {
  try {
    const list = JSON.parse(localStorage.getItem('gamenote.themes.' + key));
    if (Array.isArray(list)) return list.filter(name => typeof name === 'string');
  } catch { /* Neispravna pohrana. */ }
  return [];
}
function saveList(key, list) {
  try { localStorage.setItem('gamenote.themes.' + key, JSON.stringify(list)); }
  catch { /* Pohrana nije dostupna. */ }
}
function toggleFavorite(name) {
  if (favorites.value.includes(name)) favorites.value = favorites.value.filter(item => item !== name);
  else favorites.value.push(name);
  saveList('favorites', favorites.value);
}
function resetLook() {
  mode.value = 'all';
  search.value = '';
  switchTheme('dark');
  themeStore.setTcgMode(false);
  cardSizeStore.saveCardSize('medium');
}

const switchTheme = (themeName) => {
  recent = [themeName, ...recent.filter(name => name !== themeName)].slice(0, 5);
  saveList('recent', recent);
  themeStore.setTheme(themeName);
};
</script>

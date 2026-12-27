<template>
  <div class="overflow-hidden">
    <div class="hero min-h-[calc(85dvh-64px)] bg-base-100 pb-10 relative">
      <!-- Rotirajući GameCards (Netflix stil) -->
    <LandingMarquee v-if="mounted" />

    <!-- Overlay za čitljivost teksta -->
    <div class="absolute inset-0 z-[1] bg-base-100/60 backdrop-blur-[1.8px] pointer-events-none" aria-hidden="true"></div>

    <!-- Glatki prijelaz prema sadržaju iznad i ispod -->
    <div class="absolute inset-x-0 top-0 h-20 sm:h-24 z-[1] bg-gradient-to-b from-base-100 to-transparent pointer-events-none" aria-hidden="true"></div>
    <div class="absolute inset-x-0 bottom-0 h-20 sm:h-28 z-[1] bg-gradient-to-t from-base-100 via-base-100/40 to-transparent pointer-events-none" aria-hidden="true"></div>

    <div class="hero-content text-center flex-col relative z-10">
        
        <button type="button" class="relative w-64 sm:w-80 md:w-96 max-w-full select-none touch-manipulation rounded-xl"
          :disabled="!mounted || !theme.animationsEnabled" @click="greet">
          <span class="relative block motion-safe:transition-transform duration-300" :class="{ 'make-room': greeting }">
            <img v-if="greeting" class="hello pointer-events-none absolute bottom-0 h-full w-auto max-w-none"
              :src="wave" alt="" width="224" height="224" @load="endGreeting" @error="reset" />
            <GamenoteBanner class="relative w-full h-auto object-contain drop-shadow-2xl" draggable="false" />
          </span>
          <LogoSparkles v-if="taps" :key="taps" :count="taps" />
        </button>

        <div class="max-w-3xl mt-4">
          <h1 class="text-4xl md:text-6xl font-extrabold text-base-content mb-6">{{ $t('landingView.yourGamingJournal') }}<span class="text-[#F9461F]">.</span></h1>
          <p class="text-lg md:text-xl text-base-content/80 mb-8 max-w-2xl mx-auto">
            {{ $t('landingView.organizeTheGamesYourePlaying') }}
          </p>

          <div class="flex flex-col sm:flex-row gap-4 justify-center w-full px-4 sm:px-0">
            <RouterLink to="/register" class="btn btn-primary btn-lg  shadow-xl sm:w-auto w-full hover:-translate-y-1 hover:scale-105 transition-all">{{ $t('common.createAccount') }}</RouterLink>
            <RouterLink to="/login" class="btn btn-outline btn-lg sm:w-auto w-full hover:-translate-y-1 transition-all bg-base-100/50 backdrop-blur-sm">{{ $t('common.signIn') }}</RouterLink>
          </div>
        </div>
      </div>
    </div>

    <section id="mogucnosti" class="py-16 md:py-20 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto relative z-10 scroll-mt-8">
      <div class="mb-12 text-center md:text-left">
        <h2 class="text-3xl md:text-5xl font-black mb-4 tracking-tight text-[#F9461F]">{{ $t('landingView.everyGameHasAStory') }}</h2>
        <p class="text-base-content/70 text-xl max-w-2xl">{{ $t('landingView.saveWhereYouLeftOff') }}</p>
      </div>
      <div class="features-grid">
        <article class="feature-card feature-library">
          <div class="feature-copy">
            <span class="feature-label text-[#F9461F]">{{ $t('landingView.yourCollection') }}</span>
            <h3 class="text-2xl md:text-3xl font-bold">{{ $t('landingView.aLibraryForEveryStage') }}</h3>
            <p class="text-base-content/70 text-lg">{{ $t('landingView.forWhatYourePlayingNow') }}</p>
          </div>
          <LandingPreview kind="library" />
        </article>
        <article class="feature-card feature-details">
          <div class="feature-copy">
            <span class="feature-label text-warning">{{ $t('landingView.exploreEveryDetail') }}</span>
            <h3 class="text-2xl font-bold">{{ $t('landingView.everythingAboutAGameIn') }}</h3>
            <p class="text-base-content/70 text-lg">{{ $t('landingView.fromTheSynopsisAndGallery') }}</p>
          </div>
          <LandingPreview kind="details" />
        </article>
        <article class="feature-card feature-import">
          <div class="feature-copy">
            <span class="feature-label text-accent">{{ $t('landingView.lessManualEntry') }}</span>
            <h3 class="text-2xl font-bold">{{ $t('landingView.steamAndPlaystationImporters') }}</h3>
            <p class="text-base-content/70 text-lg">{{ $t('landingView.importSelectedGamesAvailableHours') }}</p>
          </div>
          <LandingPreview kind="import" />
          <p class="text-xs text-base-content/60 px-1">{{ $t('landingView.steamNeedsAPublicProfile') }}</p>
        </article>
        <article class="feature-card feature-summary">
          <div class="feature-copy">
            <span class="feature-label text-success">{{ $t('landingView.everyHourCounts') }}</span>
            <h3 class="text-2xl md:text-3xl font-bold">{{ $t('landingView.yourPlaytimeOverview') }}</h3>
            <p class="text-base-content/70 text-lg">{{ $t('landingView.hoursStatsAndProgressFor') }}</p>
          </div>
          <LandingPreview kind="summary" />
        </article>
      </div>
      <p class="text-center text-base-content/70 mt-12 max-w-2xl mx-auto">{{ $t('landingView.yourJournalWithNoAds') }} <RouterLink to="/privacy" class="link">{{ $t('landingView.readThePrivacyPolicy') }}</RouterLink>.</p>
    </section>

    <section class="py-20 md:py-28 bg-gradient-to-b from-base-100 to-base-200">
      <div class="max-w-4xl mx-auto text-center px-4">
        <h2 class="text-4xl md:text-5xl font-black mb-6">{{ $t('landingView.whichGameWillYouLog') }}</h2>
        <p class="text-base-content/70 text-xl mb-10 max-w-2xl mx-auto font-medium">
          {{ $t('landingView.createAFreeAccountToday') }}
        </p>
        <RouterLink to="/register" class="btn btn-primary btn-lg shadow-primary/40 shadow-2xl hover:-translate-y-2 hover:scale-110 transition-all duration-300 text-lg px-10 rounded-full">
          {{ $t('landingView.getStartedForFree') }}
        </RouterLink>
      </div>
    </section>
  </div>
</template>

<script setup>
import { ref, onMounted, onUnmounted, watch, defineAsyncComponent } from 'vue'
import { useThemeStore } from '../stores/theme'
import LogoSparkles from '../components/LogoSparkles.vue'
import wave from '../assets/lea-hello.webp'
import GamenoteBanner from '../components/GamenoteBanner.vue'
import LandingPreview from '../components/LandingPreview.vue'

const LandingMarquee = defineAsyncComponent(() => import('../components/LandingMarquee.vue'))
const theme = useThemeStore()
const greeting = ref(false)
const taps = ref(0)
let timer

function reset() {
  clearTimeout(timer)
  taps.value = 0
  greeting.value = false
}

function greet(event) {
  if (greeting.value || !theme.animationsEnabled || matchMedia('(prefers-reduced-motion: reduce)').matches) return
  clearTimeout(timer)
  taps.value++
  if (taps.value < 5 && event.detail !== 0) {
    timer = setTimeout(reset, 450)
    return
  }
  greeting.value = true
}

function endGreeting() {
  timer = setTimeout(reset, 2850)
}

watch(() => theme.animationsEnabled, reset)
onUnmounted(reset)

const mounted = ref(false)
onMounted(() => { mounted.value = true })
</script>

<style scoped>
.hello { right: 98.5%; }
@media (width < 24rem) {
  .make-room { transform: translateX(1.35rem) scale(.95); }
}
.features-grid { display: grid; grid-template-columns: minmax(0, 1fr); gap: 1.5rem; }
.feature-card { display: grid; gap: 1.5rem; padding: 1.5rem; border: 1px solid var(--color-base-300); border-radius: 1.75rem; background: var(--color-base-100); box-shadow: 0 10px 30px #0001; min-width: 0; }
.feature-copy { display: flex; flex-direction: column; justify-content: center; gap: 1rem; padding: .5rem; }
.feature-label { font-size: .8rem; font-weight: 700; }
.feature-import, .feature-summary {
  align-content: start;
  content-visibility: auto;
  contain-intrinsic-block-size: auto 36rem;
}
@media (min-width: 1024px) {
  .features-grid { grid-template-columns: repeat(12, minmax(0, 1fr)); gap: 2rem; }
  .feature-library, .feature-details { grid-column: span 12; }
  .feature-library { grid-template-columns: minmax(0, .8fr) minmax(0, 1.2fr); align-items: center; padding: 2rem; gap: 2rem; }
  .feature-import { grid-column: span 4; }
  .feature-summary { grid-column: span 8; }
}
@media (max-width: 480px) { .feature-card { padding: .75rem; gap: 1rem; } .feature-copy { padding: .75rem; } }
</style>

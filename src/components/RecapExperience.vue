<template>
  <div class="recap flex flex-col min-h-0 min-w-0 bg-base-100" :class="{ 'recap-backward': backward }" @keydown="navigateKeys">
    <div ref="scroller" class="recap-scroll flex-1 min-h-0 overflow-y-auto focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary"
      tabindex="0" role="region" :aria-label="heading"
      @touchstart.passive="startSwipe" @touchend.passive="endSwipe" @touchcancel="swipeStart = null">
      <Transition mode="out-in" enter-active-class="recap-slide-active" leave-active-class="recap-slide-active"
        enter-from-class="recap-slide-enter" leave-to-class="recap-slide-leave">
        <article :key="page" class="recap-page">
          <div v-if="page === 'hero'" class="recap-hero flex flex-col items-center justify-center text-center gap-5 p-6 sm:p-10">
            <img :src="logo" alt="" class="w-16 sm:w-20 object-contain" />
            <h2 class="flex flex-col items-center">
              <span class="font-black text-2xl sm:text-4xl tracking-tight">{{ $t('recap.title') }}</span>
              <span class="sr-only">{{ review.year }}</span>
              <span class="recap-year" aria-hidden="true">{{ review.year }}</span>
            </h2>
            <p v-if="review.preview" class="text-sm">{{ $t('recap.preview') }}</p>
          </div>

          <div v-else class="recap-content px-5 py-5 sm:px-10 sm:py-7">
            <h2 class="text-2xl sm:text-4xl font-black mb-4 text-pretty">{{ heading }}</h2>

            <ul v-if="page === 'start'" role="list" class="grid gap-3 sm:grid-cols-2 sm:gap-5">
              <li v-for="{ game, label, badge } in milestones" :key="label" class="card bg-base-200 overflow-hidden">
                <RecapCover :image="game.image" class="aspect-[5/2] sm:aspect-video rounded-none" />
                <div class="card-body gap-2 p-4 sm:p-5">
                  <p class="badge badge-soft h-auto self-start py-1 text-base-content" :class="badge">{{ $t(label) }}</p>
                  <h3 class="text-xl font-black break-words"><RecapGameLink :game="game" :preview="review.preview" /></h3>
                  <p class="text-sm text-base-content/80"><time :datetime="game.date">{{ date(game.date) }}</time><span v-if="game.platform"> · {{ game.platform }}</span></p>
                </div>
              </li>
            </ul>

            <template v-else-if="page === 'numbers'">
              <dl class="grid grid-cols-3 gap-2 sm:gap-3">
                <div v-for="{ key, color } in totals" :key="key" class="rounded-box bg-base-200 px-2 py-3 sm:px-4">
                  <dt class="text-xs sm:text-sm text-base-content/80">{{ $t(`recap.${key}`) }}</dt>
                  <dd class="recap-total text-3xl sm:text-5xl font-black break-words" :style="{ '--recap-total-color': color }">
                    <RecapCount :value="review.totals[key]" />
                  </dd>
                </div>
              </dl>
              <p v-if="review.totals.started >= 5" class="mt-3 text-sm sm:text-base">
                {{ $t('recap.completion', { started: number(review.totals.started), finished: number(review.totals.finishedStarted), date: date(lastDay, false) }) }}
              </p>
              <div v-if="platformHours.length || review.genres.length" class="mt-4 grid gap-3 sm:grid-cols-2">
                <section v-if="platformHours.length" class="rounded-box bg-base-200 p-3 sm:p-4">
                  <h3 class="flex items-center justify-between gap-2 font-bold">
                    {{ $t('recap.hoursByPlatform') }}
                    <span v-if="review.totals.hours" class="badge badge-info badge-soft whitespace-nowrap text-base-content" :title="$t('recap.savedPlaytime')">{{ hours(review.totals.hours) }}</span>
                  </h3>
                  <dl class="mt-3 space-y-1.5 text-sm">
                    <div v-for="(item, position) in platformHours" :key="item.name"
                      class="recap-ranking-row flex items-center justify-between gap-2 rounded-field px-2 py-1.5"
                      :class="{ 'recap-gold': position === 0, 'recap-silver': position === 1, 'recap-bronze': position === 2 }">
                      <dt class="recap-ranked-name flex min-w-0 items-center gap-2 font-semibold">
                        <span class="recap-rank" aria-hidden="true">{{ position + 1 }}</span>
                        <span aria-hidden="true"><PlatformIcon :name="item.name" class="size-4.5" /></span>
                        <span class="min-w-0 break-words">{{ item.name }}</span>
                      </dt>
                      <dd class="shrink-0 font-bold tabular-nums">{{ hours(item.hours) }}</dd>
                    </div>
                  </dl>
                </section>
                <section v-if="review.genres.length" class="rounded-box bg-base-200 p-3 sm:p-4">
                  <h3 class="font-bold">{{ $t('recap.topGenres') }}</h3>
                  <ol role="list" class="mt-3 space-y-1.5 text-sm">
                    <li v-for="(item, position) in review.genres" :key="item.name"
                      class="recap-ranking-row flex items-center justify-between gap-2 rounded-field px-2 py-1.5"
                      :class="{ 'recap-gold': position === 0, 'recap-silver': position === 1, 'recap-bronze': position === 2 }">
                      <span class="recap-ranked-name flex min-w-0 items-center gap-2 font-semibold">
                        <span class="recap-rank" aria-hidden="true">{{ position + 1 }}</span>
                        <span aria-hidden="true"><GenreIcon :genre="item.name" class-name="size-4.5" /></span>
                        <span class="min-w-0 break-words">{{ item.name }}</span>
                      </span>
                      <strong v-if="item.hours != null" class="shrink-0 tabular-nums">{{ hours(item.hours) }}</strong>
                    </li>
                  </ol>
                </section>
              </div>
              <p v-if="review.totals.hours" class="mt-3 text-xs text-base-content/75">{{ $t('recap.savedHoursHint') }}</p>
            </template>

            <template v-else-if="page === 'months'">
              <div class="mb-4 flex flex-wrap items-end justify-between gap-2">
                <div>
                  <p class="text-2xl sm:text-3xl font-black capitalize">{{ month(review.topMonth) }}</p>
                  <p class="text-sm text-base-content/80">{{ $t('recap.activeEntries', { count: number(topMonth.active) }) }}</p>
                </div>
                <span class="badge badge-info badge-soft h-auto py-1 text-base-content">
                  {{ $t('recap.monthCounts', { started: number(topMonth.started), finished: number(topMonth.finished) }) }}
                </span>
              </div>
              <RecapTimeline :months="review.months" :top-month="review.topMonth" :year="review.year" />
            </template>

            <template v-else-if="page === 'taste'">
              <section v-if="genreBlend || review.tasteProfile?.genreCount > 1" class="card bg-base-200 p-4 sm:p-6">
                <div v-if="genreBlend">
                  <h3 class="mb-3 text-sm font-bold">{{ $t('recap.genreBlend') }}</h3>
                  <p class="flex flex-wrap items-center gap-2 text-xl font-black sm:text-3xl">
                    <template v-for="(genre, position) in [genreBlend.first, genreBlend.second]" :key="genre">
                      <span v-if="position" class="text-base-content/60">+</span>
                      <span class="inline-flex min-w-0 items-center gap-2 wrap-anywhere">
                        <GenreIcon :genre="genre" aria-hidden="true" class-name="recap-genre-icon size-6 shrink-0 sm:size-7" />
                        {{ genre }}
                      </span>
                    </template>
                  </p>
                  <p class="mt-2 text-sm text-base-content/80">{{ $t('recap.genreBlendGames', { count: number(genreBlend.count) }) }}</p>
                </div>
                <p v-if="review.tasteProfile?.genreCount > 1" class="flex items-baseline gap-2"
                  :class="{ 'mt-3 border-t border-base-300 pt-3': genreBlend }">
                  <span class="recap-genre-icon text-2xl font-black"><RecapCount :value="review.tasteProfile.genreCount" /></span>
                  <span class="text-sm font-semibold">{{ $t('recap.genreVariety') }}</span>
                </p>
              </section>
              <section v-if="review.tasteShift" class="card mt-3 bg-base-200 p-4 sm:p-6">
                <h3 class="mb-3 text-sm font-bold">{{ $t('recap.tasteShift') }}</h3>
                <div class="grid grid-cols-2 divide-x divide-base-300">
                  <div v-for="half in ['first', 'second']" :key="half" class="min-w-0 pe-3 last:ps-3 last:pe-0 sm:pe-5 sm:last:ps-5">
                    <p class="text-xs text-base-content/80">{{ $t(half === 'first' ? 'recap.firstHalf' : 'recap.secondHalf') }}</p>
                    <p class="mt-1 flex items-center gap-2 wrap-anywhere font-bold">
                      <GenreIcon :genre="review.tasteShift[half]" aria-hidden="true" class-name="recap-genre-icon size-5 shrink-0" />
                      {{ review.tasteShift[half] }}
                    </p>
                  </div>
                </div>
              </section>
            </template>

            <ul v-else-if="page === 'surprises'" role="list" class="grid gap-4 sm:grid-cols-2">
              <li v-for="story in surprises" :key="story.kind" class="bg-base-200 rounded-box overflow-hidden">
                <RecapCover :image="story.image" class="aspect-[2/1] rounded-none" />
                <div class="p-4">
                  <h3 class="font-bold">{{ $t(`recap.${story.kind}Title`) }}</h3>
                  <p class="mt-1 text-lg font-bold break-words"><RecapGameLink :game="story" :preview="review.preview" /></p>
                  <p class="mt-1 text-sm text-base-content/80">
                    {{ $t(`recap.${story.kind}${story.kind === 'unlocked' && story.detail === 'trophies_psn' ? 'Trophies' : 'Detail'}`,
                      { date: date(story.date), value: number(story.value), detail: story.detail }) }}
                  </p>
                </div>
              </li>
            </ul>

            <template v-else-if="page === 'game'">
              <p v-if="review.favorites.length" class="mb-4 text-sm sm:text-base text-base-content/80">{{ $t('recap.favoriteSubtitle') }}</p>
              <div class="relative isolate overflow-hidden rounded-box bg-base-200 sm:flex sm:items-stretch">
                <AchievementIcon name="trophy" class="pointer-events-none absolute -bottom-5 -end-3 size-36 rotate-[-14deg] text-warning/20 sm:size-48" />
                <RecapCover :image="featured.image" class="relative aspect-[2/1] w-full rounded-none sm:aspect-[4/3] sm:w-2/5" />
                <div class="relative min-w-0 flex-1 p-4 sm:p-6">
                  <p class="text-2xl sm:text-3xl font-black break-words"><RecapGameLink :game="featured" :preview="review.preview" /></p>
                  <p v-if="featured.rating" class="badge badge-warning badge-soft mt-2 h-auto py-1 text-base-content">{{ $t('recap.rating', { rating: number(featured.rating) }) }}</p>
                  <time v-if="!review.favorites.length" class="mt-1 block" :datetime="featured.date">{{ date(featured.date) }}</time>
                  <dl v-if="featured.platform || featured.hours != null || featured.achievements != null"
                    class="mt-4 flex flex-wrap gap-x-6 gap-y-2 text-sm" :aria-label="$t('recap.favoriteMetadata')">
                    <div v-if="featured.platform"><dt class="text-base-content/80">{{ $t('recap.platform') }}</dt><dd class="font-bold break-words">{{ featured.platform }}</dd></div>
                    <div v-if="featured.hours != null"><dt class="text-base-content/80">{{ $t('recap.savedPlaytime') }}</dt><dd class="font-bold tabular-nums">{{ hours(featured.hours) }}</dd></div>
                    <div v-if="featured.achievements != null">
                      <dt class="text-base-content/80">{{ $t(achievementLabel(featured)) }}</dt>
                      <dd class="font-bold tabular-nums">{{ number(featured.achievements) }}</dd>
                    </div>
                  </dl>
                </div>
              </div>
              <div v-if="review.favorites.length > 1" class="mt-5">
                <h3 class="font-bold mb-2">{{ $t('recap.moreFavorites') }}</h3>
                <ul role="list" class="grid grid-cols-2 gap-3">
                  <li v-for="favorite in review.favorites.slice(1)" :key="favorite.id" class="card min-w-0 overflow-hidden bg-base-200 text-sm sm:flex-row">
                    <RecapCover :image="favorite.image" class="recap-favorite-cover aspect-[3/2] shrink-0 rounded-none sm:aspect-[4/3] sm:w-28 lg:w-36" />
                    <div class="min-w-0 p-3 sm:self-center">
                      <strong class="block break-words"><RecapGameLink :game="favorite" :preview="review.preview" /></strong>
                      <span v-if="favorite.rating" class="text-base-content/80">{{ $t('recap.rating', { rating: number(favorite.rating) }) }}</span>
                      <span v-else-if="favorite.hours > 0" class="text-base-content/80" :title="$t('recap.savedPlaytime')">{{ hours(favorite.hours) }}</span>
                      <span v-else-if="favorite.achievements != null" class="text-base-content/80">{{ $t(achievementLabel(favorite)) }} · {{ number(favorite.achievements) }}</span>
                    </div>
                  </li>
                </ul>
              </div>
            </template>

            <RecapCollectible v-else :review="review" :account-label="accountLabel" :avatar-url="avatarUrl"
              :highlight="collectibleHighlight" :top-platform="platformHours[0]?.name || review.platforms[0]?.name"
              :month-label="review.topMonth ? month(review.topMonth) : ''" />
          </div>
        </article>
      </Transition>
    </div>

    <nav class="recap-controls shrink-0 border-t border-base-300 px-4 py-3 sm:px-6" :aria-label="$t('recap.navigation')">
      <div class="flex items-center gap-3 mb-2">
        <progress class="progress progress-primary flex-1" :value="index + 1" :max="pages.length" :aria-label="$t('recap.progress')"></progress>
        <span aria-live="polite" class="tabular-nums text-sm">{{ index + 1 }} / {{ pages.length }}<span class="sr-only"> {{ heading }}</span></span>
      </div>
      <div class="flex justify-between gap-3">
        <button class="btn btn-ghost btn-sm" type="button" :disabled="index === 0" @click="move(-1)">{{ $t('recap.back') }}</button>
        <button class="btn btn-primary btn-sm" type="button" :disabled="index === pages.length - 1" @click="move(1)">{{ $t('recap.next') }}</button>
      </div>
    </nav>
  </div>
</template>

<script setup>
import { computed, nextTick, ref } from 'vue';
import { formatLocale, t } from '../i18n/index.js';
import logo from '../assets/newAssets/GamenoteMainLogo.png';
import { recapCalendarDate, recapSurprises, recapYearColors } from '../services/recap.js';
import AchievementIcon from './AchievementIcon.vue';
import GenreIcon from './GenreIcon.vue';
import PlatformIcon from './PlatformIcon.vue';
import RecapCount from './RecapCount.vue';
import RecapCover from './RecapCover.vue';
import RecapCollectible from './RecapCollectible.vue';
import RecapGameLink from './RecapGameLink.vue';
import RecapTimeline from './RecapTimeline.vue';

const props = defineProps({ review: { type: Object, required: true }, accountLabel: String, avatarUrl: String });
const index = ref(0);
const backward = ref(false);
const scroller = ref(null);
const yearColors = computed(() => recapYearColors(props.review.year));
const surprises = computed(() => recapSurprises(props.review.surprises));
const featured = computed(() => props.review.favorites[0] || props.review.finale || undefined);
const featuredLabel = computed(() => t(props.review.favorites.length ? 'recap.favorite' : 'recap.finale'));
const genreBlend = computed(() => props.review.tasteProfile?.blend);
const totals = [
  { key: 'added', color: 'var(--color-info)' },
  { key: 'started', color: 'var(--color-primary)' },
  { key: 'finished', color: 'var(--color-success)' },
];
const milestones = computed(() => {
  const { first, firstFinished } = props.review;
  const result = [];
  if (first) result.push({ game: first, label: first.kind === 'started' ? 'recap.firstStarted' : 'recap.firstAdded', badge: 'badge-info' });
  if (firstFinished) result.push({ game: firstFinished, label: 'recap.firstFinished', badge: 'badge-success' });
  return result;
});
const platformHours = computed(() => props.review.platforms.filter(item => item.hours > 0).sort((a, b) => b.hours - a.hours));
const collectibleHighlight = computed(() => {
  if (featured.value) return { game: featured.value, label: t(props.review.favorites.length ? 'gamerCard.favoriteGame' : 'recap.finale') };
  const firstStory = surprises.value[0];
  if (firstStory) return { game: firstStory, label: t(`recap.${firstStory.kind}Title`) };
  const first = milestones.value[0];
  return first ? { game: first.game, label: t(first.label) } : null;
});
const topMonth = computed(() => props.review.months.find(record => record.month === props.review.topMonth));
const lastDay = computed(() => {
  const end = recapCalendarDate(props.review.rangeEndExclusive);
  end.setUTCDate(end.getUTCDate() - 1);
  return end.toISOString().slice(0, 10);
});
const pages = computed(() => {
  const review = props.review;
  const result = ['hero'];
  if (milestones.value.length) result.push('start');
  result.push('numbers');
  if (topMonth.value) result.push('months');
  if (genreBlend.value || review.tasteProfile?.genreCount > 1 || review.tasteShift) result.push('taste');
  if (surprises.value.length) result.push('surprises');
  if (featured.value) result.push('game');
  result.push('collectible');
  return result;
});
const page = computed(() => pages.value[index.value]);
const heading = computed(() => {
  if (page.value === 'hero') return t('recap.edition', { year: props.review.year });
  if (page.value === 'game') return featuredLabel.value;
  return t(`recap.${page.value}`);
});
let swipeStart = null;

function date(value, withYear = true) {
  if (!value) return '';
  return new Intl.DateTimeFormat(formatLocale.value, {
    day: 'numeric', month: 'long', year: withYear ? 'numeric' : undefined, timeZone: 'UTC',
  }).format(recapCalendarDate(value));
}

function month(value) {
  return new Intl.DateTimeFormat(formatLocale.value, { month: 'long', timeZone: 'UTC' })
    .format(new Date(Date.UTC(props.review.year, value - 1, 1)));
}

function number(value) {
  return value == null ? '' : new Intl.NumberFormat(formatLocale.value).format(value);
}

function hours(value) {
  return t('recap.hoursShort', { hours: number(value) });
}

function achievementLabel(game) {
  return game.achievementKind === 'trophies_psn' ? 'recap.savedTrophies' : 'recap.savedAchievements';
}

async function move(step) {
  const target = index.value + step;
  if (target < 0 || target >= pages.value.length) return;
  backward.value = step < 0;
  index.value = target;
  if (scroller.value) scroller.value.scrollTop = 0;
  await nextTick();
  if (document.activeElement?.disabled) scroller.value?.focus({ preventScroll: true });
}

function navigateKeys(event) {
  if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
  if (!['ArrowDown', 'ArrowUp', 'ArrowRight', 'ArrowLeft', 'PageDown', 'PageUp'].includes(event.key)) return;
  if (event.target.closest('input, select, textarea, [contenteditable="true"]')) return;
  const forward = ['ArrowDown', 'ArrowRight', 'PageDown'].includes(event.key);
  const area = scroller.value;
  if (area?.contains(event.target) && !['ArrowRight', 'ArrowLeft'].includes(event.key)) {
    const canScroll = forward ? area.scrollTop + area.clientHeight < area.scrollHeight - 1 : area.scrollTop > 0;
    if (canScroll) return;
  }
  event.preventDefault();
  move(forward ? 1 : -1);
}

function startSwipe(event) {
  const area = scroller.value;
  if (event.touches.length !== 1 || area.scrollHeight > area.clientHeight + 1) return;
  swipeStart = { x: event.touches[0].clientX, y: event.touches[0].clientY };
}

function endSwipe(event) {
  if (!swipeStart) return;
  const point = event.changedTouches[0];
  const deltaY = point.clientY - swipeStart.y;
  const deltaX = point.clientX - swipeStart.x;
  swipeStart = null;
  if (Math.abs(deltaY) >= 55 && Math.abs(deltaY) > Math.abs(deltaX)) move(deltaY < 0 ? 1 : -1);
}

function focusPage() {
  scroller.value?.focus({ preventScroll: true });
}

defineExpose({ focusPage, navigateKeys });
</script>

<style scoped>
.recap {
  --recap-ink-0: v-bind('yearColors[0]');
  --recap-ink-1: v-bind('yearColors[1]');
  --recap-ink-2: v-bind('yearColors[2]');
  --recap-ink-3: v-bind('yearColors[3]');
  --recap-slide-offset: 1.25rem;
  height: min(52rem, 82dvh);
}
.recap-backward { --recap-slide-offset: -1.25rem; }
@media (width < 64rem) {
  .recap { height: max(12rem, calc(100dvh - 12.75rem - env(safe-area-inset-bottom, 0px))); }
}
.modal-box .recap { height: auto; flex: 1; }
.recap-scroll { overscroll-behavior: contain; }
@media (width >= 64rem) {
  .recap-scroll { container-type: size; }
}
.recap-page { min-height: 100%; display: grid; }
.recap-content { align-self: center; min-width: 0; }
.recap-genre-icon { color: var(--recap-ink-0); }
.recap-total {
  --recap-total-color: var(--color-base-content);
  color: color-mix(in oklab, var(--recap-total-color) 68%, var(--color-base-content));
}
.recap-gold { --recap-medal: #eab043; }
.recap-silver { --recap-medal: #9fb3cf; }
.recap-bronze { --recap-medal: #ca824f; }
.recap-ranking-row { background-color: color-mix(in oklab, var(--recap-medal, transparent) 20%, var(--color-base-200)); }
.recap-ranked-name { color: color-mix(in oklab, var(--recap-medal, var(--color-base-content)) 40%, var(--color-base-content)); }
.recap-rank {
  display: grid;
  place-items: center;
  inline-size: 1.2rem;
  block-size: 1.2rem;
  flex: none;
  border-radius: var(--radius-selector);
  background-color: color-mix(in oklab, var(--recap-medal, var(--color-base-content)) 19%, transparent);
  font-size: .68rem;
  font-variant-numeric: tabular-nums;
}
.recap-year {
  font-size: clamp(5.5rem, 21vw, 14rem);
  font-weight: 1000;
  line-height: .96;
  letter-spacing: -.075em;
  padding-inline-end: .09em;
  color: var(--recap-ink-0);
}
@supports (background-clip: text) or (-webkit-background-clip: text) {
  .recap-year {
    background-image:
      radial-gradient(ellipse at 37% 40%, var(--recap-ink-1) 8%, transparent 55%),
      radial-gradient(ellipse at 67% 63%, var(--recap-ink-2) 8%, transparent 59%),
      linear-gradient(132deg, var(--recap-ink-3) 5%, var(--recap-ink-0) 42%, var(--recap-ink-1) 72%, var(--recap-ink-2));
    background-size: 205% 195%, 195% 220%, 215% 195%;
    background-position: 5% 18%, 95% 82%, 10% 12%;
    -webkit-background-clip: text;
    background-clip: text;
    color: transparent;
  }
  @media (prefers-reduced-motion: no-preference) {
    .recap-year { animation: recap-color-drift 7s cubic-bezier(.35, .08, .55, .94) infinite; }
  }
}
@keyframes recap-color-drift {
  0%, 100% { background-position: 5% 18%, 95% 82%, 10% 12%; }
  24% { background-position: 98% 18%, 2% 82%, 92% 12%; }
  48% { background-position: 98% 100%, 2% 0, 92% 92%; }
  70% { background-position: 30% 59%, 72% 21%, 55% 78%; }
  87% { background-position: 0 57%, 100% 51%, 1% 41%; }
}
.recap-controls { padding-bottom: max(.75rem, env(safe-area-inset-bottom)); }
@media (prefers-reduced-motion: no-preference) {
  .recap-slide-active { transition: opacity .16s ease, transform .16s ease; }
  .recap-slide-enter { opacity: 0; transform: translateY(var(--recap-slide-offset)); }
  .recap-slide-leave { opacity: 0; transform: translateY(calc(-1 * var(--recap-slide-offset))); }
}
@media (forced-colors: active) {
  .recap-year { animation: none; background: none; color: CanvasText; }
}
</style>

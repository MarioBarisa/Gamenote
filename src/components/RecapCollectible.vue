<template>
  <div class="recap-collectible mx-auto w-full max-w-[36rem]">
    <div class="relative">
      <svg ref="card" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 720 720" role="img" :aria-label="description"
        class="block aspect-square w-full rounded-box shadow-lg" font-family="Arial, sans-serif" fill="var(--color-base-content)">
        <defs>
          <clipPath :id="`${id}-frame`"><rect width="720" height="720" rx="33" /></clipPath>
          <clipPath :id="`${id}-avatar`"><circle cx="76" cy="74" r="36" /></clipPath>
          <clipPath :id="`${id}-poster`"><rect x="464" y="302" width="202" height="198" rx="15" /></clipPath>
          <linearGradient :id="`${id}-year`" x1="0%" y1="0%" x2="95%" y2="100%">
            <stop v-for="(ink, index) in yearColors" :key="index" :offset="index / (yearColors.length - 1)" :stop-color="ink" />
          </linearGradient>
        </defs>
        <g :clip-path="`url(#${id}-frame)`">
          <rect width="720" height="720" fill="var(--color-base-100)" />
          <GamenoteLogo class="recap-card-watermark" x="124" y="170" width="472" height="380"
            :color="accent" opacity=".11" />

          <circle cx="76" cy="74" r="36" :fill="accent" fill-opacity=".14" />
          <image v-if="avatar" class="recap-card-avatar" :href="avatar" x="40" y="38" width="72" height="72"
            :clip-path="`url(#${id}-avatar)`" preserveAspectRatio="xMidYMid slice" aria-hidden="true" />
          <text v-else class="recap-card-avatar-fallback" x="76" y="85" text-anchor="middle" font-size="31"
            font-weight="800" aria-hidden="true">{{ avatarInitial }}</text>
          <text x="126" :y="accountLabel ? 70 : 83" font-size="33" font-weight="800">{{ $t('recap.title') }}</text>
          <text v-if="accountLabel" x="126" y="100" font-size="22" fill-opacity=".85">{{ identity }}</text>
          <text x="680" y="93" text-anchor="end" font-size="68" font-weight="900" letter-spacing="-2"
            :fill="`url(#${id}-year)`">{{ review.year }}</text>

          <g v-for="({ key, value }, index) in numbers" :key="key" :transform="`translate(${40 + index * 224} 165)`">
            <text y="54" :font-size="value.length > 6 ? 42 : 62" font-weight="900" letter-spacing="-2" :fill="accent">{{ value }}</text>
            <text y="87" font-size="25" font-weight="600">{{ $t(key) }}</text>
          </g>

          <g v-if="highlight">
            <rect x="40" y="283" width="640" height="235" rx="22" fill="var(--color-base-200)" fill-opacity=".66" />
            <g :clip-path="`url(#${id}-poster)`">
              <rect x="464" y="302" width="202" height="198" fill="var(--color-base-300)" />
              <image v-if="cover" x="464" y="302" width="202" height="198" :href="cover"
                preserveAspectRatio="xMidYMid slice" />
              <g v-else class="recap-poster-fallback">
                <circle cx="565" cy="401" r="63" :fill="accent" fill-opacity=".14" />
                <AchievementIcon :name="highlight.game.id === review.favorites[0]?.id ? 'trophy' : 'bookmark'"
                  x="531" y="367" width="68" height="68" :color="accent" />
              </g>
            </g>
            <g transform="translate(62 340)">
              <text font-size="24" font-weight="600" fill-opacity=".86">{{ highlight.label }}</text>
              <text v-for="(line, index) in highlightTitle.lines" :key="index" :y="52 + index * 40"
                :font-size="highlightTitle.size" font-weight="800">{{ line }}</text>
              <text v-if="gameDetails" :y="highlightTitle.lines.length > 1 ? 132 : 94" font-size="23"
                fill-opacity=".84">{{ gameDetails }}</text>
            </g>
          </g>

          <path d="M40 550H680" stroke="var(--color-base-300)" stroke-width="1.5" />
          <g v-for="{ key, x, valueX, value, lines } in highlights" :key="key" :transform="`translate(${x} 587)`">
            <text font-size="20" font-weight="600" fill-opacity=".86">{{ $t(key) }}</text>
            <GenreIcon v-if="key === 'common.favoriteGenre' && value" :genre="value" class-name="recap-card-genre"
              x="0" y="15" width="30" height="30" :color="accent" aria-hidden="true" />
            <text v-for="(line, lineIndex) in lines" :key="lineIndex" :x="valueX" :y="40 + lineIndex * 29"
              font-size="28" font-weight="800">{{ line }}</text>
          </g>
          <g v-if="topPlatform">
            <text x="368" y="587" text-anchor="middle" font-size="20" font-weight="600"
              fill-opacity=".86">{{ $t('recap.favoritePlatform') }}</text>
            <text v-for="(line, index) in platformLines" :key="index" x="368" :y="628 + index * 26"
              text-anchor="middle" font-size="24" font-weight="800">{{ line }}</text>
          </g>
          <text v-if="review.preview" x="40" y="692" font-size="20" fill-opacity=".8">{{ $t('recap.preview') }}</text>
          <g class="recap-card-brand" transform="translate(548 677)" opacity=".8" aria-hidden="true">
            <GamenoteLogo y="2" width="18" height="15" color="var(--color-base-content)" />
            <text x="25" y="15" font-size="18" font-weight="600">gamenote.eu</text>
          </g>
          <rect x=".75" y=".75" width="718.5" height="718.5" rx="32.25" fill="none" stroke="var(--color-base-300)" stroke-width="1.5" />
        </g>
      </svg>
      <div class="recap-confetti" aria-hidden="true">
        <span v-for="(spark, index) in confetti" :key="index" class="recap-spark"
          :class="{ 'recap-spark-star': index % 3 !== 0 }" :style="spark"></span>
      </div>
    </div>
    <div class="flex flex-wrap justify-center gap-2 mt-4">
      <button class="btn btn-primary btn-sm" type="button" :disabled="exporting" @click="download">
        <span v-if="exporting" class="loading loading-spinner loading-xs" aria-hidden="true"></span>
        {{ $t('recap.download') }}
      </button>
      <button v-if="shareable" class="btn btn-outline btn-sm" type="button" @click="share">{{ $t('recap.sharePng') }}</button>
    </div>
    <p v-if="error" class="text-error text-sm text-center mt-2" role="alert">{{ $t('recap.exportFailed') }}</p>
  </div>
</template>

<script setup>
import { computed, nextTick, onBeforeUnmount, onMounted, ref, useId, watch } from 'vue';
import { t } from '../i18n/index.js';
import { exportGamerCard, fitCardText, formatCardNumber } from '../services/gamerCard.js';
import { recapYearColors, visibleRecapCover } from '../services/recap.js';
import AchievementIcon from './AchievementIcon.vue';
import GamenoteLogo from './GamenoteLogo.vue';
import GenreIcon from './GenreIcon.vue';

const props = defineProps({
  review: { type: Object, required: true },
  accountLabel: String,
  avatarUrl: String,
  highlight: Object,
  topPlatform: String,
  monthLabel: String,
});
const id = useId();
const card = ref(null);
const avatar = ref('');
const cover = ref('');
const exporting = ref(false);
const error = ref(false);
const shareable = ref(null);
const yearColors = computed(() => recapYearColors(props.review.year));
const accent = computed(() => yearColors.value[0]);
const identity = computed(() => fitCardText(props.accountLabel || '', 370, 22, 1, 400)[0]);
const platformLines = computed(() => fitCardText(props.topPlatform || '', 220, 24, 2, 800));
const avatarInitial = computed(() => Array.from(props.accountLabel?.replace(/^@/, '').trim() || '?')[0].toLocaleUpperCase());
const highlightTitle = computed(() => {
  const title = props.highlight?.game.title || '';
  const lines = fitCardText(title, 384, 40, 2, 800);
  if (lines.at(-1)?.endsWith('…')) return { lines: fitCardText(title, 384, 34, 2, 800), size: 34 };
  return { lines, size: 40 };
});
const gameDetails = computed(() => {
  const game = props.highlight?.game;
  const hours = game?.hours == null ? null : t('recap.hoursShort', { hours: formatCardNumber(game.hours) });
  const details = [game?.platform, hours].filter(Boolean).join(' · ');
  return fitCardText(details, 384, 23, 1, 400)[0];
});
const numbers = computed(() => {
  const totals = props.review.totals;
  return [
    { key: 'common.playtime', value: t('recap.hoursShort', { hours: formatCardNumber(totals.hours ?? 0) }) },
    { key: 'recap.started', value: formatCardNumber(totals.started) },
    { key: 'recap.finished', value: formatCardNumber(totals.finished) },
  ];
});
const highlights = computed(() => [
  { key: 'common.favoriteGenre', value: props.review.genres[0]?.name, x: 40, valueX: 40, width: 172 },
  { key: 'recap.busiestMonth', value: props.monthLabel, x: 505, valueX: 0, width: 176 },
].map(item => ({
  ...item,
  valueX: item.value ? item.valueX : 0,
  lines: fitCardText(item.value || '—', item.width, 28, 2, 800),
})));
const description = computed(() => [
  t('recap.collectible'), t('recap.edition', { year: props.review.year }), props.accountLabel,
  ...numbers.value.map(({ key, value }) => `${t(key)} ${value}`),
  props.highlight?.label, props.highlight?.game.title, gameDetails.value,
  ...highlights.value.map(({ key, value }) => `${t(key)} ${value || t('common.noDataYet')}`),
  props.topPlatform && `${t('recap.favoritePlatform')} ${props.topPlatform}`,
].filter(Boolean).join(' · '));
const fileName = computed(() => `gamenote-recap-${props.review.year}.png`);
const confetti = ref([]);
onMounted(() => {
  const perEdge = 18;
  confetti.value = Array.from({ length: perEdge * 4 }, (_, index) => {
    const edge = index % 4;
    const position = `${7 + (Math.floor(index / 4) + .5) / perEdge * 86}%`;
    const drift = randomBetween(-15, 15);
    const distance = randomBetween(12, 27);
    return {
      left: [position, 'calc(100% + 2px)', position, '-2px'][edge],
      top: ['-2px', position, 'calc(100% + 2px)', position][edge],
      '--spark-x': `${[drift, distance, drift, -distance][edge]}px`,
      '--spark-y': `${[-distance, drift, distance, drift][edge]}px`,
      '--spark-size': `${randomBetween(7, 14)}px`,
      '--spark-delay': `${randomBetween(0, 250)}ms`,
      '--spark-duration': `${randomBetween(630, 1150)}ms`,
      '--spark-rotation': `${randomBetween(-165, 165)}deg`,
      '--spark-color': index % 5 === 0 ? 'var(--color-warning)' : `var(--recap-ink-${Math.floor(index / 4) % 4})`,
    };
  });
});
let active = true;
let avatarReady = Promise.resolve();
let coverReady = Promise.resolve();
onBeforeUnmount(() => { active = false; });

function randomBetween(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

watch(() => props.avatarUrl, (url, _, onCleanup) => {
  avatar.value = '';
  const src = visibleRecapCover(url);
  if (!src) {
    avatarReady = Promise.resolve();
    return;
  }
  const controller = new AbortController();
  onCleanup(() => controller.abort());
  avatarReady = (async () => {
    try {
      const { loadCardAvatar } = await import('../services/cardAvatar.js');
      const data = await loadCardAvatar(src, controller.signal);
      if (!controller.signal.aborted) avatar.value = data;
    } catch {
      if (!controller.signal.aborted) avatar.value = '';
    }
  })();
}, { immediate: true });

watch(() => props.highlight?.game.image, (url, _, onCleanup) => {
  cover.value = '';
  const src = visibleRecapCover(url);
  if (!src) {
    coverReady = Promise.resolve();
    return;
  }
  coverReady = new Promise(resolve => {
    const image = new Image();
    image.crossOrigin = 'anonymous';
    image.referrerPolicy = 'no-referrer';
    function finish() {
      clearTimeout(timer);
      image.onload = image.onerror = null;
      image.removeAttribute('src');
      resolve();
    }
    const timer = setTimeout(finish, 4500);
    onCleanup(finish);
    image.onerror = finish;
    image.onload = () => {
      try {
        const canvas = document.createElement('canvas');
        canvas.width = 404;
        canvas.height = 396;
        const scale = Math.max(canvas.width / image.naturalWidth, canvas.height / image.naturalHeight);
        const width = image.naturalWidth * scale;
        const height = image.naturalHeight * scale;
        canvas.getContext('2d').drawImage(image, (canvas.width - width) / 2, (canvas.height - height) / 2, width, height);
        cover.value = canvas.toDataURL('image/jpeg', 0.88);
      } catch {
        cover.value = '';
      } finally {
        finish();
      }
    };
    image.src = src;
  });
}, { immediate: true });

async function download() {
  error.value = false;
  exporting.value = true;
  try {
    let pendingAvatar;
    let pendingCover;
    do {
      pendingAvatar = avatarReady;
      pendingCover = coverReady;
      await Promise.all([pendingAvatar, pendingCover]);
      await nextTick();
    } while (active && (pendingAvatar !== avatarReady || pendingCover !== coverReady));
    if (!active) return;
    const snapshot = card.value.cloneNode(true);
    const style = getComputedStyle(card.value);
    for (const token of ['--color-base-100', '--color-base-200', '--color-base-300', '--color-base-content']) {
      snapshot.style.setProperty(token, style.getPropertyValue(token));
    }
    const blob = await exportGamerCard(snapshot);
    if (!active) return;
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = fileName.value;
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 30000);
    const file = new File([blob], fileName.value, { type: 'image/png' });
    shareable.value = navigator.canShare?.({ files: [file] }) ? file : null;
  } catch {
    error.value = true;
  } finally {
    exporting.value = false;
  }
}

async function share() {
  error.value = false;
  try { await navigator.share({ files: [shareable.value] }); }
  catch (failure) { if (failure.name !== 'AbortError') error.value = true; }
}
</script>

<style scoped>
@media (width >= 64rem) {
  .recap-collectible { max-width: 33rem; }
  @supports (max-width: 1cqh) {
    .recap-collectible { max-width: clamp(18rem, calc(100cqh - 10.25rem), 33rem); }
  }
}
.recap-confetti {
  --spark-reach: .46;
  display: none;
  position: absolute;
  inset: 0;
  pointer-events: none;
}
@media (width >= 64rem) {
  .recap-confetti { --spark-reach: 1; }
}
.recap-spark {
  --spark-size: 10px;
  --spark-color: var(--color-info);
  --spark-duration: 900ms;
  --spark-rotation: 0deg;
  position: absolute;
  width: var(--spark-size);
  height: calc(var(--spark-size) * .55);
  border-radius: .2em;
  background-color: var(--spark-color);
  opacity: 0;
}
.recap-spark-star {
  height: var(--spark-size);
  clip-path: polygon(50% 0, 62% 36%, 100% 50%, 62% 64%, 50% 100%, 38% 64%, 0 50%, 38% 36%);
}
@media (prefers-reduced-motion: no-preference) {
  .recap-confetti { display: block; }
  .recap-spark { animation: recap-confetti-burst var(--spark-duration) ease-out var(--spark-delay) both; }
}
@media (forced-colors: active) {
  .recap-confetti { display: none; }
}
@keyframes recap-confetti-burst {
  0% { opacity: 0; transform: translate(-50%, -50%) scale(.25); }
  19% { opacity: 1; }
  56% { opacity: .9; }
  100% {
    opacity: 0;
    transform: translate(calc(-50% + var(--spark-x) * var(--spark-reach)), calc(-50% + var(--spark-y) * var(--spark-reach)))
      scale(.75) rotate(var(--spark-rotation));
  }
}
</style>

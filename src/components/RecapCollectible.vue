<template>
  <div class="recap-collectible mx-auto w-full max-w-[36rem]">
    <div class="card-arrival relative">
      <RecapTilt class="recap-arrival">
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
            <text x="680" y="93" text-anchor="end" font-size="68" class="recap-card-year"
              font-family="var(--default-font-family, system-ui, sans-serif)" style="font-weight: 1000" letter-spacing="-.055em"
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
      </RecapTilt>
      <div class="recap-confetti" aria-hidden="true">
        <span v-for="(spark, index) in confetti" :key="index" class="recap-spark"
          :class="{ 'recap-spark-star': index % 3 === 0 }" :style="spark"></span>
      </div>
    </div>
    <div class="flex flex-wrap justify-center gap-2 mt-4">
      <button class="btn btn-primary btn-sm" type="button" :disabled="!!exporting" @click="exportCard('download')">
        <span v-if="exporting === 'download'" class="loading loading-spinner loading-xs" aria-hidden="true"></span>
        {{ $t('recap.download') }}
      </button>
      <button class="btn btn-outline btn-sm" type="button" :disabled="!!exporting || !preparedFile" @click="exportCard('share')">
        <span v-if="exporting === 'share'" class="loading loading-spinner loading-xs" aria-hidden="true"></span>
        {{ $t('recap.sharePng') }}
      </button>
    </div>
    <p v-if="copied" class="text-sm text-center mt-2" role="status">{{ $t('recap.pngCopied') }}</p>
    <p v-if="error" class="text-error text-sm text-center mt-2" role="alert">{{ $t(error) }}</p>
  </div>
</template>

<script setup>
import { computed, nextTick, onBeforeUnmount, onMounted, ref, useId, watch } from 'vue';
import { locale, t } from '../i18n/index.js';
import { useThemeStore } from '../stores/theme.js';
import { exportGamerCard, fitCardText, formatCardNumber } from '../services/gamerCard.js';
import { recapYearColors, visibleRecapCover } from '../services/recap.js';
import { confettiColors } from './recapShapes.js';
import RecapTilt from './RecapTilt.vue';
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
const theme = useThemeStore();
const preparedFile = ref(null);
let preparation;
const avatar = ref('');
const cover = ref('');
const exporting = ref('');
const error = ref('');
const copied = ref(false);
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
    const origin = 7 + (Math.floor(index / 4) + .5) / perEdge * 86;
    const position = `${origin}%`;
    const side = edge === 1 || edge === 3;
    let spread = randomBetween(48, 132);
    if (!side) spread = randomBetween(20, 76) * (origin < 50 ? -1 : 1);
    let lift = randomBetween(24, 70);
    if (edge === 0) lift = randomBetween(12, 24);
    if (edge === 2) lift = randomBetween(10, 20);
    return {
      left: [position, 'calc(100% + 2px)', position, '-2px'][edge],
      top: ['-2px', position, 'calc(100% + 2px)', position][edge],
      '--compact-spread': side ? .09 : .3,
      '--spark-x': `${edge === 3 ? -spread : spread}px`,
      '--spark-y': `${edge === 2 ? lift : -lift}px`,
      '--spark-fall': `${side ? randomBetween(30, 78) : randomBetween(3, 7)}px`,
      '--spark-size': `${randomBetween(8, 14)}px`,
      '--spark-delay': `${randomBetween(15, 123) + (index >= 48 ? 320 : 0)}ms`,
      '--spark-duration': `${randomBetween(1520, 2380)}ms`,
      '--spark-rotation': `${randomBetween(-360, 360)}deg`,
      '--spark-color': confettiColors[index % confettiColors.length],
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

async function prepareFile() {
  await Promise.all([avatarReady, coverReady]);
  await nextTick();
  if (!active || !card.value) return;
  const snapshot = card.value.cloneNode(true);
  const year = card.value.querySelector('.recap-card-year');
  snapshot.querySelector('.recap-card-year').setAttribute('font-family', getComputedStyle(year).fontFamily);
  const style = getComputedStyle(card.value);
  for (const token of ['--color-base-100', '--color-base-200', '--color-base-300', '--color-base-content']) {
    snapshot.style.setProperty(token, style.getPropertyValue(token));
  }
  const blob = await exportGamerCard(snapshot);
  return new File([blob], fileName.value, { type: 'image/png' });
}

async function refreshFile() {
  preparedFile.value = null;
  copied.value = false;
  error.value = '';
  const pending = prepareFile();
  preparation = pending;
  try {
    const file = await pending;
    if (active && preparation === pending) preparedFile.value = file;
  } catch {
    if (!active || preparation !== pending) return;
    preparation = null;
    error.value = 'recap.exportFailed';
  }
}

watch([props, locale, () => theme.currentTheme], refreshFile, { immediate: true, deep: true, flush: 'post' });

async function exportCard(action) {
  if (exporting.value) return;
  error.value = '';
  copied.value = false;
  exporting.value = action;
  try {
    if (action === 'share') {
      const file = preparedFile.value;
      if (!file) return;
      if (navigator.share && navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file] });
      } else if (navigator.clipboard?.write && window.ClipboardItem) {
        await navigator.clipboard.write([new ClipboardItem({ 'image/png': file })]);
        copied.value = true;
      } else {
        error.value = 'recap.shareFailed';
      }
      return;
    }
    if (!preparation) await refreshFile();
    let pending;
    do {
      pending = preparation;
      await pending;
    } while (active && pending !== preparation);
    if (!active || !preparedFile.value) return;
    const url = URL.createObjectURL(preparedFile.value);
    const link = document.createElement('a');
    link.href = url;
    link.download = fileName.value;
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 30000);
  } catch (failure) {
    if (action === 'share' && failure.name === 'AbortError') return;
    error.value = action === 'share' ? 'recap.shareFailed' : 'recap.exportFailed';
  } finally {
    exporting.value = '';
  }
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
  --spark-reach: .55;
  display: none;
  position: absolute;
  inset: 0;
  pointer-events: none;
}
@media (width >= 64rem) {
  .recap-confetti { --spark-reach: 1; }
}
.recap-spark {
  --compact-spread: .3;
  --spark-fall: 0px;
  --spread: var(--compact-spread);
  --spark-size: 10px;
  --spark-color: var(--color-info);
  --spark-duration: 1305ms;
  --spark-rotation: 0deg;
  position: absolute;
  width: var(--spark-size);
  height: calc(var(--spark-size) * .55);
  border-radius: .2em;
  background-color: var(--spark-color);
  opacity: 0;
}
@media (width >= 740px) {
  .recap-spark { --spread: .55; }
}
@media (width >= 64rem) {
  .recap-spark { --spread: 1; }
}
.recap-spark:nth-child(5n) {
  height: var(--spark-size);
  border-radius: 50%;
  clip-path: none;
  scale: .58;
}
.recap-spark-star {
  height: var(--spark-size);
  clip-path: polygon(50% 0, 62% 36%, 100% 50%, 62% 64%, 50% 100%, 38% 64%, 0 50%, 38% 36%);
}
@media (prefers-reduced-motion: no-preference) {
  .card-arrival { --landing: .64s; }
  .recap-arrival { animation: land .96s cubic-bezier(.18,.75,.22,1) backwards; }
  .card-arrival::after {
    content: '';
    position: absolute;
    inset: 0;
    border-radius: 4.6%;
    pointer-events: none;
    background: linear-gradient(115deg, transparent 36%, #71fff333 44%, #fff8 49%, #ec98ff44 54%, transparent 62%) 100% 0 / 300% 100%;
    opacity: 0;
    animation: glint .94s .12s ease-out;
  }
  .recap-confetti { display: block; }
  .recap-spark { animation: recap-confetti-burst var(--spark-duration) calc(var(--landing) + var(--spark-delay)) both; }
  .recap-confetti::before {
    content: '';
    position: absolute;
    inset: 0;
    border-radius: 5%;
    box-shadow: 0 0 22px var(--recap-ink-1), 0 0 44px var(--recap-ink-3);
    animation: recap-flash 1.19s calc(var(--landing) - .26s) ease-out both;
  }
}
@media (forced-colors: active) {
  .recap-confetti { display: none; }
}
@keyframes land {
  0%, 100% { pointer-events: none; }
  from { opacity: 0; transform: perspective(65rem) translateY(5%) rotateY(-26deg) rotateZ(-6deg) scale(.8); }
  67% { opacity: 1; transform: perspective(65rem) rotateY(2deg) scale(1.015); }
}
@keyframes glint {
  12%, 85% { opacity: 1; }
  to { background-position: 0 0; }
}
@keyframes recap-flash {
  0%, 100% { opacity: 0; }
  24% { opacity: .7; }
}
@keyframes recap-confetti-burst {
  0% {
    opacity: 0;
    transform: translate(-50%, -50%) scale(.25);
    animation-timing-function: cubic-bezier(.15,.7,.4,1);
  }
  10% { opacity: 1; }
  46% {
    transform: translate(calc(-50% + var(--spark-x) * var(--spread) * .8), calc(-50% + var(--spark-y) * var(--spark-reach)))
      rotate(calc(var(--spark-rotation) * .6)) scale(1.15);
    animation-timing-function: ease-in;
  }
  67% { opacity: 1; }
  100% {
    opacity: 0;
    transform: translate(calc(-50% + var(--spark-x) * var(--spread)), calc(-50% + (var(--spark-y) + var(--spark-fall)) * var(--spark-reach)))
      rotate(var(--spark-rotation)) rotateX(240deg) scale(.65);
  }
}
</style>

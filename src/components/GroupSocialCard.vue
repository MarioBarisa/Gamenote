<template>
  <svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630" font-family="Lato, sans-serif">
    <defs>
      <linearGradient id="shade">
        <stop offset="0" stop-color="#090a16" stop-opacity=".54" />
        <stop offset="1" stop-color="#090a16" stop-opacity=".32" />
      </linearGradient>
      <linearGradient id="vertical" x2="0" y2="1">
        <stop offset="0" stop-color="#08091a" stop-opacity=".25" />
        <stop offset=".48" stop-color="#08091a" stop-opacity="0" />
        <stop offset="1" stop-color="#08091a" stop-opacity=".53" />
      </linearGradient>
      <clipPath id="poster"><rect width="248" height="372" rx="17" /></clipPath>
      <linearGradient id="empty" x2="1" y2="1">
        <stop offset="0" stop-color="#7561d8" /><stop offset="1" stop-color="#b96cce" />
      </linearGradient>
    </defs>
    <rect width="1200" height="630" fill="#0e101e" />
    <image v-if="background" width="1200" height="630" :href="background" />
    <rect width="1200" height="630" fill="url(#shade)" />
    <rect width="1200" height="630" fill="url(#vertical)" />
    <image :href="banner" x="54" y="46" width="334" height="66" />
    <text x="54" :y="lines.length === 1 ? 252 : 208" fill="#e1e2ed" :font-size="fit('@' + username, 33)">@{{ username }}</text>
    <text v-for="(line, index) in lines" :key="index" x="50" :y="lines.length === 1 ? 340 : 284 + index * 64"
      fill="white" :font-size="titleSize" font-weight="700" :letter-spacing="-titleSize / 34.5">{{ line }}</text>
    <g transform="translate(54 383)">
      <rect :width="183 + (String(count).length - 1) * 18" height="58" rx="29" fill="#fff" fill-opacity=".09" stroke="#fff" stroke-opacity=".22" />
      <g transform="translate(23 13)" fill="none" stroke="#ff815e" stroke-width="3" stroke-linecap="round">
        <rect x="1" y="11" width="30" height="20" rx="3" /><path d="M5 6H27M10 1H22" />
      </g>
      <text x="67" y="39" fill="#fff" font-size="30" font-weight="700">{{ groupGameCount(count) }}</text>
    </g>
    <g v-for="{ image, offset } in cards" :key="offset"
      :transform="`translate(${808 + offset * 115} ${282 + offset * offset * 22}) rotate(${offset * 10.5}) scale(${scale - Math.abs(offset) * .06}) translate(-124 -186)`">
      <rect v-for="k in 12" :key="k" :x="2 - k * 2" :y="12 - k * 2" :width="244 + k * 4" :height="368 + k * 4"
        :rx="15 + k * 2" fill="#030413" opacity=".032" />
      <image v-if="image" width="248" height="372" clip-path="url(#poster)" :href="image" />
      <g v-else>
        <rect width="248" height="372" rx="17" fill="url(#empty)" />
        <GamenoteLogo x="56" y="131" width="136" height="110" color="#fff" />
      </g>
      <rect x="1" y="1" width="246" height="370" rx="16" fill="none" stroke="#fff" stroke-opacity=".32" stroke-width="2" />
    </g>
    <text x="54" y="577" font-size="26" fill="#c6c7d2">gamenote.eu</text>
  </svg>
</template>

<script setup>
import banner from '../assets/newAssets/GamenoteBannerDarkMode.png?inline';
import GamenoteLogo from './GamenoteLogo.vue';
import { groupGameCount } from '../services/groupPresentation.js';

const props = defineProps({
  username: String, name: String, count: Number, background: String,
  posters: { type: Array, default: () => [] },
});

const covers = props.posters.length ? props.posters : [{}, {}, {}];
const scale = .91 + (5 - covers.length) * .07;
const cards = covers.map(({ image }, i) => ({ image, offset: i - (covers.length - 1) / 2 }))
  .sort((a, b) => Math.abs(b.offset) - Math.abs(a.offset));

function fit(text, limit) {
  let width = 0;
  for (const char of text) {
    if (/[ilj .,!:]/.test(char)) width += .26;
    else if (/[tfr]/.test(char)) width += .36;
    else if (/[MWmw@]/.test(char)) width += .99;
    else if (/[a-z0-9čćžšđ_-]/.test(char)) width += .55;
    else width += .82;
  }
  return Math.min(limit, Math.floor(385 / width));
}

const letters = Array.from(props.name.trim());
const title = letters.length > 40 ? letters.slice(0, 39).join('') + '…' : letters.join('');
const lines = [title];
if (fit(title, 69) < 44) {
  const chars = Array.from(title);
  const middle = Math.ceil(chars.length / 2);
  let split = middle;
  for (let i = 0; i <= middle / 2; i++) {
    if (chars[middle - i] === ' ') { split = middle - i; break; }
    if (chars[middle + i] === ' ') { split = middle + i; break; }
  }
  lines[0] = chars.slice(0, split).join('').trim();
  lines.push(chars.slice(split).join('').trim());
}
const titleSize = Math.min(...lines.map(line => fit(line, lines.length === 1 ? 69 : 60)));
</script>

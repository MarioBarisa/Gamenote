<template>
  <svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630" font-family="Lato, sans-serif">
    <defs>
      <linearGradient id="group"><stop offset="0" stop-color="#7561d8" /><stop offset="1" stop-color="#b96cce" /></linearGradient>
    </defs>
    <rect width="1200" height="630" fill="#101326" />
    <rect x="40" y="172" width="1120" height="330" rx="32" fill="url(#group)" opacity=".22" />
    <GamenoteLogo x="60" y="54" width="74" height="60" color="#f6f5ff" />
    <text x="154" y="100" font-size="44" font-weight="700" fill="#f6f5ff">Gamenote</text>
    <text x="88" y="264" font-size="32" fill="#d0c5ff">@{{ username }}</text>
    <text x="88" y="362" :font-size="Math.min(76, 700 / title.length)" font-weight="700" fill="#fff">{{ title }}</text>
    <text x="88" y="444" font-size="36" fill="#f0c6ff">{{ groupGameCount(count) }}</text>
    <g v-for="angle in [-18, 18, 0]" :key="angle" :transform="`rotate(${angle} 958 444)`">
      <rect x="876" y="220" width="164" height="224" rx="18" fill="url(#group)" stroke="#d0c5ff" stroke-width="4" />
    </g>
    <GamenoteLogo x="906" y="290" width="104" height="84" color="#fff" />
    <text x="600" y="568" text-anchor="middle" font-size="24" fill="#b8b8d0">gamenote.eu</text>
  </svg>
</template>

<script setup>
import GamenoteLogo from './GamenoteLogo.vue';
import { groupGameCount } from '../services/groupPresentation.js';

const props = defineProps({ username: String, name: String, count: Number });
const letters = Array.from(props.name);
const title = letters.length > 32 ? letters.slice(0, 31).join('') + '…' : props.name;
</script>

<template>
    <div class="hero-marquee absolute inset-0 z-0 overflow-hidden pointer-events-none" >
      <div aria-hidden="true" class="hero-marquee-rows grid grid-cols-1 auto-rows-fr gap-3 sm:gap-5">
        <div v-for="(row, rowIndex) in heroRows" :key="rowIndex" class="hero-marquee-fade w-full">
          <div class="hero-marquee-track h-full" :style="{ '--marquee-duration': row.duration, '--marquee-direction': row.direction, animationPlayState: paused ? 'paused' : 'running' }">
            <template v-for="copy in 3" :key="copy">
              <div v-for="demo in row.games" :key="`${demo.id}-${copy}`" class="grow shrink-0 w-64 md:w-80 px-2.5">
                <GameCard :game="demo" lazy no-tcg marquee />
              </div>
            </template>
          </div>
        </div>
      </div>
      <button type="button" class="btn btn-ghost btn-xs pointer-events-auto absolute bottom-2 right-2" @click="paused = !paused" :aria-label="paused ? $t('landingMarquee.playCardAnimation') : $t('landingMarquee.pauseCardAnimation')">{{ paused ? '▶' : 'Ⅱ' }}</button>
    </div>
</template>
<script setup>
import { ref } from 'vue'
import GameCard from './GameCard.vue'
import { landingGames } from '../constants/landingGames.js'

const paused = ref(false)
const marqueeRows = [
  { duration: '42s', direction: 'normal' },
  { duration: '55s', direction: 'reverse' },
  { duration: '36s', direction: 'normal' }
]

const demoGames = [
  { id: 2, title: 'Elden Ring', platform: 'PlayStation 5', genre: 'Action, RPG', status: 'completed', rating: 4, image_url: '/landing-covers/2.webp', play_time: 96, progress_total: 100, progress_value: 82, progress_mode: 'achievements_steam' },
  { id: 3, title: 'God of War', platform: 'PlayStation 5', genre: 'Adventure, Action', status: 'backlog', rating: 5, image_url: '/landing-covers/3.webp' },
  { id: 4, title: 'The Witcher 3', platform: 'PC', genre: 'Adventure, RPG', status: 'playing', rating: 4, image_url: '/landing-covers/4.webp', play_time: 120, progress_total: 100, progress_value: 55, progress_mode: 'achievements_steam' },
  { id: 5, title: 'Stardew Valley', platform: 'Nintendo Switch', genre: 'Simulation, Indie', status: 'playing', rating: 4, image_url: '/landing-covers/5.webp', play_time: 68 },
  { id: 6, title: 'Hades', platform: 'Nintendo Switch', genre: 'Action, Indie', status: 'completed', rating: 4, image_url: '/landing-covers/6.webp', play_time: 45, start_date: '2022-05-01', end_date: '2022-06-20' },
  { id: 7, title: 'Cyberpunk 2077', platform: 'PC', genre: 'Adventure, RPG', status: 'playing', rating: 4, image_url: '/landing-covers/7.webp', play_time: 133, progress_total: 100, progress_value: 41, progress_mode: 'achievements_steam' },
  { id: 8, title: "Baldur's Gate 3", platform: 'PC', genre: 'Adventure, RPG', status: 'playing', rating: 5, image_url: '/landing-covers/8.webp', progress_total: 100, progress_value: 38, progress_mode: 'achievements_steam' },
  { id: 9, title: 'Celeste', platform: 'PC', genre: 'Platform, Indie', status: 'completed', rating: 5, image_url: '/landing-covers/9.webp', play_time: 12, start_date: '2021-08-15', end_date: '2021-08-30' },
  { id: 10, title: 'Cuphead', platform: 'Xbox Series X/S', genre: 'Action, Indie', status: 'paused', rating: 4, image_url: '/landing-covers/10.webp', progress_total: 30, progress_value: 22, progress_mode: 'achievements_steam' },
  { id: 11, title: 'Sekiro: Shadows Die Twice', platform: 'PlayStation 4', genre: 'Action, Adventure', status: 'dropped', rating: 4, image_url: '/landing-covers/11.webp' },
  { id: 12, title: 'Portal 2', platform: 'PC', genre: 'Puzzle, Adventure', status: 'completed', rating: 5, image_url: '/landing-covers/12.webp', play_time: 14, progress_total: 100, progress_value: 100, progress_mode: 'achievements_steam', start_date: '2020-11-11', end_date: '2020-11-14' },
  { id: 13, title: 'Kena: Bridge of Spirits', platform: 'PlayStation 5', genre: 'Adventure, Action', status: 'completed', rating: 5, image_url: '/landing-covers/13.webp', play_time: 22, start_date: '2023-06-01', end_date: '2023-06-18' },
  { id: 14, title: 'Monster Hunter Rise', platform: 'Nintendo Switch', genre: 'Action, RPG', status: 'playing', rating: 4, image_url: '/landing-covers/14.webp', play_time: 34, progress_total: 60, progress_value: 27, progress_mode: 'achievements_steam' },
  { id: 15, title: 'Horizon Forbidden West', platform: 'PlayStation 5', genre: 'Action, RPG', status: 'completed', rating: 5, image_url: '/landing-covers/15.webp', play_time: 53, progress_total: 100, progress_value: 71, progress_mode: 'achievements_steam' },
  { id: 16, title: 'A Plague Tale: Requiem', platform: 'Xbox Series X/S', genre: 'Adventure, RPG', status: 'playing', rating: 4, image_url: '/landing-covers/16.webp', play_time: 12, progress_total: 100, progress_value: 30, progress_mode: 'achievements_steam' },
  { id: 17, title: 'The Legend of Zelda: Breath of the Wild', platform: 'Nintendo Switch', genre: 'Action, Adventure', status: 'backlog', rating: 5, image_url: '/landing-covers/17.webp', play_time: 4 },
  { id: 18, title: 'Splatoon 2', platform: 'Nintendo Switch', genre: 'Action, Adventure', status: 'completed', rating: 5, image_url: '/landing-covers/18.webp', play_time: 40, start_date: '2022-09-20', end_date: '2022-10-12' },
  { id: 19, title: 'Genshin Impact', platform: 'PC', genre: 'Adventure, RPG', status: 'playing', rating: 4, image_url: '/landing-covers/19.webp', play_time: 1200, progress_total: 100, progress_value: 15, progress_mode: 'achievements_steam' },
  { id: 20, title: 'Super Smash Bros. Ultimate', platform: 'Nintendo Switch', genre: 'Action, Fighting', status: 'playing', rating: 5, image_url: '/landing-covers/20.webp', play_time: 58 },
  { id: 21, title: 'Forza Horizon 4', platform: 'Xbox Series X/S', genre: 'Racing, Adventure', status: 'completed', rating: 4, image_url: '/landing-covers/21.webp', play_time: 74, start_date: '2021-05-03', end_date: '2021-07-19' }
]


function shuffle(games) {
  const shuffled = [...games]
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    const game = shuffled[i]
    shuffled[i] = shuffled[j]
    shuffled[j] = game
  }
  return shuffled
}

const featured = shuffle(landingGames)
const heroRows = marqueeRows.map((row, index) => {
  const games = shuffle(demoGames).slice(0, 9)
  games.push(featured[index])
  return { ...row, games: shuffle(games) }
})
</script>
<style>
/* ====== Rotirajući GameCards marquee ====== */
.hero-marquee-rows { zoom: 0.37; }
@media (max-height: 800px) {
  .hero-marquee-rows { zoom: 0.31; }
}
@media (min-width: 640px) {
  .hero-marquee-rows {
    /* Omjer dostupne visine i triju redova. */
    zoom: clamp(0.25, tan(atan2(85dvh - 64px, 124rem)), 0.825);
  }
}
.hero-marquee-fade {
  -webkit-mask-image: linear-gradient(to right, transparent, black 6%, black 94%, transparent);
  mask-image: linear-gradient(to right, transparent, black 6%, black 94%, transparent);
}
.hero-marquee-track {
  --marquee-duration: 42s;
  --marquee-direction: normal;
  display: flex;
  width: max-content;
  min-width: 150%;
  will-change: transform;
  animation: marquee-left var(--marquee-duration) linear infinite;
  animation-direction: var(--marquee-direction);
}

@keyframes marquee-left {
  from { transform: translateX(0); }
  to { transform: translateX(calc(-100% / 3)); }
}

@media (prefers-reduced-motion: reduce) {
  .hero-marquee-track {
    animation: none;
  }
}
</style>

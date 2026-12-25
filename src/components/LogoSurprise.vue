<template>
  <component v-bind="$attrs" :is="hero ? 'button' : 'a'" :href="hero ? undefined : router.resolve('/').href"
    :type="hero ? 'button' : undefined" :aria-label="hero ? undefined : $t('common.gamenoteHome')"
    class="relative cursor-pointer touch-manipulation select-none" @click="tap" @blur="taps = 0">
    <slot />
    <span v-if="taps" :key="taps" aria-hidden="true" class="hint pointer-events-none absolute -right-1 top-0 text-warning"
      :style="{ fontSize: (12 + taps * 3) + 'px' }">✦</span>
    <span v-if="playing && greeting" aria-hidden="true" class="hello pointer-events-none absolute" :class="{ compact }">
      <img src="../assets/lea-wave.webp" alt="" class="face" />
      <img src="../assets/lea-wave.webp" alt="" class="hand" />
    </span>
  </component>
  <Teleport v-if="!greeting && playing" to="body">
    <div class="ride pointer-events-none fixed inset-x-0 bottom-[14dvh] z-[60] flex items-end justify-center overflow-hidden" aria-hidden="true">
      <div class="skater absolute left-0">
        <div class="board">
          <i v-for="n in 3" :key="n" class="absolute h-1 rounded-full"></i>
          <img src="../assets/lea-skate.webp" alt="" class="relative w-full drop-shadow-lg" />
        </div>
      </div>
      <span class="badge badge-accent badge-xl mb-4 -rotate-6 border-2 border-base-100 px-5 py-5 font-black italic shadow-lg">
        {{ $t('layout.leaSticker') }}
      </span>
    </div>
  </Teleport>
</template>

<script setup>
import { ref, watch, onUnmounted } from 'vue';
import { useRouter } from 'vue-router';

defineOptions({ inheritAttrs: false });
const props = defineProps({ hero: Boolean, header: Boolean });
const greeting = props.hero || props.header;
const router = useRouter();
const playing = ref(false);
const compact = ref(false);
const taps = ref(0);
let timer;
let endTimer;

function reset() {
  clearTimeout(timer);
  taps.value = 0;
}

watch(router.currentRoute, reset);

function tap(event) {
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return;
  event.preventDefault();
  if (!props.hero && (playing.value || event.detail === 0)) {
    reset();
    router.push('/');
    return;
  }
  if (playing.value) return;
  clearTimeout(timer);
  taps.value++;
  const logo = event.currentTarget;
  if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    const scale = 1 + taps.value * (greeting ? .008 : .022);
    logo.animate?.([{ scale: 1 }, { scale: .96 }, { scale }, { scale: 1 }], { duration: 250, easing: 'ease-out' });
  }
  if (taps.value < (greeting ? 3 : 5)) {
    timer = setTimeout(() => {
      reset();
      if (!props.hero) router.push('/');
    }, props.hero ? 850 : 450);
    return;
  }
  reset();
  compact.value = props.header || logo.getBoundingClientRect().top < 76;
  playing.value = true;
  endTimer = setTimeout(() => { playing.value = false; }, greeting ? 2400 : 4200);
}

onUnmounted(() => {
  reset();
  clearTimeout(endTimer);
});
</script>

<style scoped>
.ride {
  --size: clamp(9rem, 26vmin, 14rem);
  height: calc(var(--size) * 1.65);
}
.skater { display: none; width: var(--size); bottom: 1rem; }
.board i { left: 80%; width: 34%; top: 72%; background: var(--color-accent); }
.board i:nth-child(2) { top: 79%; width: 50%; background: var(--color-warning); }
.board i:nth-child(3) { top: 86%; width: 26%; background: var(--color-primary); }
.hello { right: -1rem; bottom: 84%; width: clamp(4.5rem, 12vw, 6.5rem); }
.hello.compact { right: -.75rem; bottom: 10%; width: 3.75rem; }
.face { clip-path: polygon(0 0, 68% 0, 69% 50%, 67% 56%, 71% 75%, 82% 86%, 82% 100%, 0 100%); }
.hand {
  position: absolute;
  inset: 0;
  clip-path: polygon(70% 37%, 100% 37%, 100% 86%, 79% 86%, 70% 79%, 71% 74%, 67% 56%);
  transform-origin: 75% 81%;
}
@media (prefers-reduced-motion: no-preference) {
  .hint { animation: twinkle .45s both; }
  .skater { display: block; animation: skate 2.85s linear both; }
  .board { animation: ollie 2.85s both; }
  .board i { animation: streak .45s ease-in-out infinite alternate; transform-origin: left; }
  .board i:nth-child(2) { animation-delay: -.3s; }
  .ride span { animation: stick 2.7s 1.5s both; }
  .hello { animation: peek 2.4s both; }
  .hand { animation: wave .55s .35s 3 ease-in-out; }
}
@keyframes twinkle {
  from { transform: scale(.4) rotate(-35deg); }
  40% { opacity: 1; }
  to { transform: translateY(-.8rem) rotate(25deg); opacity: 0; }
}
@keyframes skate {
  from { transform: translateX(100vw); }
  to { transform: translateX(-100%); }
}
@keyframes ollie {
  0%, 34%, 70%, 100% { transform: none; }
  38% { transform: translateY(3%) rotate(-3deg); animation-timing-function: ease-out; }
  49% { transform: translateY(-43%) rotate(12deg); }
  53% { transform: translateY(-45%) rotate(2deg); animation-timing-function: ease-in; }
  64% { transform: translateY(-2%) rotate(-7deg); }
  66% { transform: translateY(2%); }
}
@keyframes streak { to { transform: scaleX(.55); opacity: .6; } }
@keyframes stick {
  0% { opacity: 0; transform: scale(.4); }
  10% { opacity: 1; transform: scale(1.12); }
  17%, 85% { opacity: 1; transform: scale(1); }
  100% { opacity: 0; }
}
@keyframes peek {
  0%, 100% { opacity: 0; transform: translateY(25%) scale(.9); }
  14%, 84% { opacity: 1; transform: none; }
}
@keyframes wave {
  25% { transform: rotate(12deg); }
  75% { transform: rotate(-9deg); }
}
</style>

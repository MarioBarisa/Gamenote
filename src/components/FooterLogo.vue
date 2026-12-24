<template>
  <a :href="router.resolve('/').href" :aria-label="$t('common.gamenoteHome')" class="touch-manipulation select-none"
    @click="tap" @blur="reset">
    <slot />
  </a>
  <Teleport to="body">
    <div v-if="riding" class="ride pointer-events-none fixed inset-x-0 bottom-[12dvh] z-50 flex h-44 items-end justify-center overflow-hidden" aria-hidden="true">
      <img src="../assets/lea-skate.webp" alt="" class="absolute left-0 w-28 sm:w-36" />
      <span class="badge badge-accent badge-xl mb-3 -rotate-6 border-2 border-base-100 font-black italic shadow-lg">
        {{ $t('layout.leaSticker') }}
      </span>
    </div>
  </Teleport>
</template>

<script setup>
import { ref, onUnmounted } from 'vue';
import { useRouter } from 'vue-router';

const router = useRouter();
const riding = ref(false);
let taps = 0;
let timer;
let rideTimer;

function reset() {
  clearTimeout(timer);
  taps = 0;
}

function tap(event) {
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return;
  event.preventDefault();
  if (riding.value) return;
  if (event.detail === 0) {
    reset();
    router.push('/');
    return;
  }
  clearTimeout(timer);
  taps++;
  if (taps < 5) {
    timer = setTimeout(() => {
      reset();
      router.push('/');
    }, 450);
    return;
  }
  reset();
  riding.value = true;
  rideTimer = setTimeout(() => { riding.value = false; }, 3400);
}

onUnmounted(() => {
  reset();
  clearTimeout(rideTimer);
});
</script>

<style scoped>
.ride img { display: none; }
@media (prefers-reduced-motion: no-preference) {
  .ride img { display: block; animation: skate 2s linear both; }
  .ride span { animation: stick 2.4s 1s both; }
}
@keyframes skate {
  from { transform: translateX(100vw); }
  40% { transform: translateX(calc(60vw - 40%)); }
  50% { transform: translate(calc(50vw - 50%), -1.7rem) rotate(9deg); }
  60% { transform: translateX(calc(40vw - 60%)); }
  to { transform: translateX(-100%); }
}
@keyframes stick {
  0% { opacity: 0; transform: scale(.4); }
  10% { opacity: 1; transform: scale(1.12); }
  17%, 85% { opacity: 1; transform: scale(1); }
  100% { opacity: 0; }
}
</style>

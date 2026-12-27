<template>
  <canvas ref="canvas" class="ride pointer-events-none absolute inset-x-0 -top-56 z-10 h-88 w-full" aria-hidden="true"></canvas>
</template>

<script setup>
import { onMounted, onUnmounted, ref } from 'vue';
import frames from '../assets/lea-footer.webp';

const props = defineProps({ tag: { type: Object, required: true } });
const emit = defineEmits(['finish']);
const canvas = ref(null);
const sheet = new Image();
const skateFrames = [
  [160, 24], [280, 25], [390, 26], [490, 27], [600, 28], [710, 29],
  [820, 30], [920, 31], [1020, 32], [1140, 33], [1370, 34], [1850, 35],
  [2070, 36], [2200, 37], [2370, 38], [2540, 39], [2730, 24], [2900, 31], [3240, 32],
];
let frame;
let start;
let context;
let width, height, ledge, left, logoWidth, floor, size, paintColor;

function measure() {
  const box = canvas.value.getBoundingClientRect();
  const logo = props.tag.getBoundingClientRect();
  const ratio = Math.min(window.devicePixelRatio || 1, 2);
  width = box.width;
  height = box.height;
  ledge = canvas.value.parentElement.getBoundingClientRect().top - box.top;
  left = logo.left - box.left;
  logoWidth = logo.width;
  size = Math.min(128, width * .31, logoWidth * .6);
  floor = logo.top - box.top + logo.height / 2 + size * .5;
  paintColor = getComputedStyle(props.tag.querySelector('svg')).color;
  canvas.value.width = Math.round(width * ratio);
  canvas.value.height = Math.round(height * ratio);
  context.setTransform(ratio, 0, 0, ratio, 0, 0);
}

function progress(t, from, to) {
  return Math.min(1, Math.max(0, (t - from) / (to - from)));
}

// Osam nacrtanih kadrova po retku.
function draw(index, x, feet, scale = 1, angle = 0, baseline = .94) {
  const length = size * scale;
  context.save();
  context.translate(x, feet);
  context.rotate(angle);
  context.drawImage(sheet, index % 8 * 256, Math.floor(index / 8) * 256, 256, 256,
    -length / 2, -baseline * length, length, length);
  context.restore();
}

function spray(x, y, t) {
  context.save();
  context.fillStyle = paintColor;
  for (let i = 0; i < 22; i++) {
    const age = (t / 180 + i / 22) % 1;
    const spread = Math.sin(i * 19) * age;
    context.globalAlpha = .9 * (1 - age);
    context.beginPath();
    context.arc(x + size * (.16 * age + spread * .1), y + (floor - size * .5 - y) * age + spread * 9,
      .6 + age * 1.6, 0, Math.PI * 2);
    context.fill();
  }
  context.restore();
}

function tossCan(t, x) {
  const flight = progress(t, 6690, 7240);
  const bounce = progress(t, 7240, 7470);
  const lift = .46 * (1 - flight) + 1.28 * flight * (1 - flight) + .32 * bounce * (1 - bounce);
  const travel = .32 + .51 * flight + .09 * bounce;
  draw(43, x + size * travel, floor - size * (.05 + lift), .64,
    Math.PI * (2.5 * flight + .17 * Math.sin(bounce * Math.PI)), .52);
}

function render(now) {
  start ??= now;
  const t = now - start;
  if (t >= 9420) return emit('finish');
  context.clearRect(0, 0, width, height);
  const stop = left + logoWidth * .8;
  const landing = left + size * .29;
  const fade = progress(t, 9000, 9420);
  context.globalAlpha = 1 - fade;

  if (t < 3240) {
    const travel = 1 - t / 3240;
    const x = stop + size * .38 + (width - stop + size * .25) * travel ** 1.35;
    const jump = progress(t, 1190, 2070);
    const arc = 4 * jump * (1 - jump);
    const tilt = Math.sin(jump * Math.PI * 2) * .17 + arc * .04;
    const [, index] = skateFrames.find(([end]) => t < end);
    draw(index, x, ledge - arc * size * .4, 1.09, tilt, .87);
  } else if (t < 3440) {
    draw(0, stop + size * .38, ledge);
  } else {
    const roll = progress(t, 3440, 4150);
    const park = Math.min(width - size * .32, stop + size * 1.36);
    const board = park + (stop + size * .54 - park) * (1 - roll) ** 2;
    draw(1, board, ledge, .82, 0, .89);
    if (t < 3660) {
      draw(2, stop, ledge);
    } else if (t < 4240) {
      const leap = progress(t, 3660, 4240);
      draw(leap < .57 ? 3 : 4, stop + (landing - stop) * leap,
        ledge + (floor - ledge) * leap - size * 1.45 * leap * (1 - leap));
    } else if (t < 4680) {
      draw(t < 4430 ? 5 : 6, landing, floor);
    } else {
      const paint = progress(t, 4780, 6400);
      const end = left + logoWidth;
      const sweep = progress(paint, .14, 1);
      const hand = landing + (end - size * .44 - landing) * sweep;
      const x = hand + size * .58 * progress(t, 6330, 6690);
      const stroke = [7, 8, 9, 10, 9, 8, 10, 11][Math.floor(paint * 7.99)];
      const ink = (hand + size * .44 - left) / logoWidth * progress(paint, 0, .14);
      props.tag.style.clipPath = paint === 1 ? 'none' : 'inset(0 ' + (1 - ink) * 100 + '% 0 0)';
      props.tag.style.opacity = String(1 - fade);
      if (t < 6440) {
        draw(stroke, x, floor);
        if (paint > 0 && paint < 1) {
          const nozzle = stroke === 11 ? .42 : stroke === 9 ? .71 : .78;
          spray(x + size * .29, floor - size * nozzle, t);
        }
      } else if (t < 6690) {
        draw(40, x, floor, 1.06);
      } else {
        tossCan(t, end + size * .14);
        if (t < 7000) draw(41, x, floor, 1.06);
        else if (t < 7460) draw(42, x, floor);
        else if (t < 8210) draw(13, x, floor);
        else {
          const run = progress(t, 8210, 9150);
          const distance = (x + size / 2) * run ** 1.25;
          const step = Math.floor(distance / (size * .24)) % 8;
          context.save();
          context.scale(-1, 1);
          draw(16 + step, distance - x, floor, 1, 0, .98);
          context.restore();
        }
      }
    }
  }
  frame = requestAnimationFrame(render);
}

onMounted(async () => {
  context = canvas.value.getContext('2d');
  if (!context) return emit('finish');
  sheet.src = frames;
  try {
    await sheet.decode();
  } catch {
    return emit('finish');
  }
  if (!canvas.value) return;
  measure();
  window.addEventListener('resize', measure);
  frame = requestAnimationFrame(render);
});

onUnmounted(() => {
  window.removeEventListener('resize', measure);
  cancelAnimationFrame(frame);
});
</script>

const { avatarImage } = require('./_avatarImage.js');

function dominantColor(pixels) {
  // Zasićene boje imaju prednost pred sivima.
  const buckets = Array.from({ length: 24 }, () => [0, 0, 0, 0]);
  for (let i = 0; i < pixels.length; i += 3) {
    const r = pixels[i];
    const g = pixels[i + 1];
    const b = pixels[i + 2];
    const hue = Math.atan2(Math.sqrt(3) * (g - b), 2 * r - g - b);
    const bucket = buckets[(Math.round(hue * 12 / Math.PI) + 24) % 24];
    const max = Math.max(r, g, b);
    const weight = (max - Math.min(r, g, b)) ** 2 * max;
    bucket[0] += r * weight;
    bucket[1] += g * weight;
    bucket[2] += b * weight;
    bucket[3] += weight;
  }
  const color = buckets.sort((a, b) => b[3] - a[3])[0].slice(0, 3);
  const max = Math.max(...color);
  if (!max) return [145, 150, 165];
  const base = Math.min(...color) * .18;
  return color.map(value => 255 * (value - base) / (max - base));
}

async function prepareGroupPosters(urls, fetchImage, signal) {
  if (!urls.length) return [];
  const sharp = require('sharp');
  const timeout = AbortSignal.any([signal, AbortSignal.timeout(2000)]);
  const posters = await Promise.all(urls.map(async url => {
    try {
      const result = await avatarImage(url, fetchImage, timeout);
      if (result.status !== 200) return null;
      const bytes = Buffer.from(result.data.image.split(',')[1], 'base64');
      const cover = await sharp(bytes, { limitInputPixels: 16000000 })
        .autoOrient().resize(416, 624).png().toBuffer();
      const pixels = await sharp(cover).resize(50, 75).removeAlpha().raw().toBuffer();
      return { image: 'data:image/png;base64,' + cover.toString('base64'), color: dominantColor(pixels) };
    } catch {
      return null;
    }
  }));
  return posters.filter(Boolean);
}

async function groupBackground(posters) {
  const sharp = require('sharp');
  const pixels = Buffer.alloc(400 * 210 * 3);
  for (let y = 0; y < 210; y++) {
    for (let x = 0; x < 400; x++) {
      const values = [14, 16, 30];
      for (let i = 0; i < posters.length; i++) {
        const offset = i - (posters.length - 1) / 2;
        const dx = (x * 3 - (808 + offset * (143 + (300 - y * 3) * .045))) / (offset === 0 ? 82 : 94);
        const dy = (y * 3 - (289 + offset * offset * 23)) / 235;
        const glow = Math.exp(-.5 * (dx * dx + dy * dy)) * .44;
        for (let channel = 0; channel < 3; channel++) values[channel] += glow * posters[i].color[channel];
      }
      for (let channel = 0; channel < 3; channel++) pixels[(y * 400 + x) * 3 + channel] = Math.min(255, values[channel]);
    }
  }
  const png = await sharp(pixels, { raw: { width: 400, height: 210, channels: 3 } }).png().toBuffer();
  return 'data:image/png;base64,' + png.toString('base64');
}

module.exports = { prepareGroupPosters, groupBackground };

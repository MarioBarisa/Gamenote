import { mkdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import sharp from 'sharp';

const steam = id => `https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/${id}/library_600x900.jpg`;
const igdb = id => `https://images.igdb.com/igdb/image/upload/t_cover_big/${id}.jpg`;
const sources = {
  1: steam(367520), 2: steam(1245620), 3: steam(1593500), 4: steam(292030),
  5: steam(413150), 6: steam(1145360), 7: steam(1091500), 8: steam(1086940),
  9: steam(504230), 10: steam(268910), 11: steam(814380), 12: steam(620),
  13: igdb('co3t3j'), 14: steam(1446780), 15: igdb('co2gvu'), 16: steam(1182900),
  17: 'https://upload.wikimedia.org/wikipedia/en/c/c6/The_Legend_of_Zelda_Breath_of_the_Wild.jpg',
  18: igdb('cob8r9'), 19: igdb('co8p06'),
  20: 'https://upload.wikimedia.org/wikipedia/en/5/50/Super_Smash_Bros._Ultimate.jpg',
  21: steam(1293830), 'demo-tlou': steam(1888930), 'demo-dokev': igdb('co56d8'),
};

const output = 'public/landing-covers';
const sourceFolder = process.argv[2];
await mkdir(output, { recursive: true });

for (const [id, url] of Object.entries(sources)) {
  let input;
  if (sourceFolder) {
    input = await readFile(join(sourceFolder, id + '.jpg'));
  } else {
    const response = await fetch(url, { signal: AbortSignal.timeout(20000) });
    if (!response.ok) throw new Error(`${response.status}: ${url}`);
    input = Buffer.from(await response.arrayBuffer());
  }
  const image = sharp(input).rotate();
  if (id.startsWith('demo-') || id === '1') {
    const name = id === '1' ? 'demo-hollow' : id;
    await image.resize({ width: 440, withoutEnlargement: true })
      .webp({ quality: 91 }).toFile(join(output, name + '.webp'));
    continue;
  }

  await image.resize({ width: 320, withoutEnlargement: true })
    .webp({ quality: 80 }).toFile(join(output, id + '.webp'));
}

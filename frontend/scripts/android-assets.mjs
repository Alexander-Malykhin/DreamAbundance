import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import sharp from 'sharp';

const logo = 'src/assets/logo/logo.webp';
const res = 'android/app/src/main/res';
const background = '#0c0b10';

async function render(folder, name, pipeline) {
    const directory = join(res, folder);
    await mkdir(directory, { recursive: true });
    await pipeline.png().toFile(join(directory, name + '.png'));
}

// Keep the full circular mark inside the mask of both the launcher and system splash.
async function roundLogo(size) {
    const mask =
        '<svg width="' +
        size +
        '" height="' +
        size +
        '"><circle cx="50%" cy="50%" r="50%" fill="white"/></svg>';
    return sharp(logo)
        .resize(size, size)
        .composite([{ input: Buffer.from(mask), blend: 'dest-in' }])
        .png()
        .toBuffer();
}

function centered(width, height, image, color) {
    return sharp({ create: { width, height, channels: 4, background: color } }).composite([
        { input: image, gravity: 'center' },
    ]);
}

const densities = [
    ['mdpi', 1, 320, 480],
    ['hdpi', 1.5, 480, 800],
    ['xhdpi', 2, 720, 1280],
    ['xxhdpi', 3, 960, 1600],
    ['xxxhdpi', 4, 1280, 1920],
];
for (const [density, scale, width, height] of densities) {
    const folder = 'mipmap-' + density;
    const size = 48 * scale;
    const canvas = 108 * scale;
    const mark = await roundLogo(66 * scale);
    await render(folder, 'ic_launcher', sharp(logo).resize(size, size));
    await render(folder, 'ic_launcher_round', sharp(await roundLogo(size)));
    await render(folder, 'ic_launcher_foreground', centered(canvas, canvas, mark, '#00000000'));

    // Fallback for the plugin's non-system splash, including landscape.
    const splash = await roundLogo(144 * scale);
    await render('drawable-port-' + density, 'splash', centered(width, height, splash, background));
    await render('drawable-land-' + density, 'splash', centered(height, width, splash, background));
}
await render('drawable', 'splash', centered(480, 480, await roundLogo(144), background));
console.log('Android resources generated from ' + logo);

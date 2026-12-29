import sharp from 'sharp';

export const toWebp = (png: Buffer) => sharp(png).webp({ quality: 75, effort: 6 }).toBuffer();

// The picture's own size: the browser rounds a box that isn't whole pixels outwards.
export async function sizeOf(picture: Buffer) {
    const { width, height } = await sharp(picture).metadata();
    return { width, height };
}

const pixels = (picture: Buffer) => sharp(picture).ensureAlpha().raw().toBuffer({ resolveWithObject: true });

// Text and photos are sometimes drawn a little differently from one run to the next, and WebP spreads that to the pixels around them.
// So a screen changed when some pixels are clearly different, or when many are slightly different (a new background).
const CLEARLY = 40;
const CLEARLY_BUDGET = 20;
const SLIGHTLY = 8;
const SLIGHTLY_SHARE = 0.002;

export async function samePicture(before: Buffer, after: Buffer): Promise<boolean> {
    const [a, b] = await Promise.all([pixels(before), pixels(after)]);
    if (a.info.width !== b.info.width || a.info.height !== b.info.height) return false;
    let clearly = 0;
    let slightly = 0;
    for (let at = 0; at < a.data.length; at += 4) {
        const off = Math.max(...[0, 1, 2, 3].map((channel) => Math.abs(a.data[at + channel] - b.data[at + channel])));
        if (off > CLEARLY) clearly += 1;
        if (off > SLIGHTLY) slightly += 1;
    }
    return clearly <= CLEARLY_BUDGET && slightly <= (a.data.length / 4) * SLIGHTLY_SHARE;
}

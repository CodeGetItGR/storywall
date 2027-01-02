import { describe, expect, it } from 'vitest';

import { SAMPLE_GRADUATES, SAMPLE_PHOTOS } from '@/lib/printDesigns/__fixtures__/sampleDesign';
import type { PrintDesignDocument, PrintItem } from '@/lib/printDesigns/document';
import { lowResPhotos, photoDpi } from '@/lib/printDesigns/sharpness';

const photo = (id: string, mediaId: string, w: number, zoom = 1): PrintItem => ({
    id,
    type: 'photo',
    x: 0,
    y: 0,
    w,
    h: w * 0.75,
    rotation: 0,
    frame: 'rect',
    source: { kind: 'media', mediaId },
    crop: { zoom, cx: 0.5, cy: 0.5 },
});
const doc = (items: PrintItem[]): PrintDesignDocument => ({
    version: 1,
    product: 'poster',
    size: 'poster-a3',
    look: 'plain',
    palette: 'navy',
    edited: true,
    graduates: SAMPLE_GRADUATES,
    items,
});

describe('sharpness', () => {
    it('computes the effective dpi at the printed size', () => {
        // 2560 px across 254 mm (10 in) = 256 dpi.
        expect(photoDpi(photo('a', 'm1', 254) as never, SAMPLE_PHOTOS['media:m1'])).toBeCloseTo(256);
    });

    it('zooming in lowers the dpi', () => {
        expect(photoDpi(photo('a', 'm1', 254, 2) as never, SAMPLE_PHOTOS['media:m1'])).toBeCloseTo(128);
    });

    it("lists photos under the product's threshold (posters: 120)", () => {
        // m5 is 800 px wide: across 254 mm that is 80 dpi.
        expect(lowResPhotos(doc([photo('sharp', 'm1', 254), photo('soft', 'm5', 254)]), { photos: SAMPLE_PHOTOS })).toEqual(['soft']);
    });
});

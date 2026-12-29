import { describe, expect, it } from 'vitest';

import { galleryAccept, isSamsungInternet } from '@/lib/galleryAccept';
import { PHOTO_ACCEPT } from '@/lib/invitation/photoUpload';
import { ICON_ACCEPT } from '@/lib/invitation/programIconUpload';

const SAMSUNG =
    'Mozilla/5.0 (Linux; Android 16; SAMSUNG SM-S938B) AppleWebKit/537.36 (KHTML, like Gecko) SamsungBrowser/29.0 Chrome/136.0.0.0 Mobile Safari/537.36';
const CHROME = 'Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/154.0.0.0 Mobile Safari/537.36';
const IPHONE =
    'Mozilla/5.0 (iPhone; CPU iPhone OS 18_6 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.6 Mobile/15E148 Safari/604.1';

describe('isSamsungInternet', () => {
    it('is true only in Samsung Internet', () => {
        expect(isSamsungInternet(SAMSUNG)).toBe(true);
        expect(isSamsungInternet(CHROME)).toBe(false);
        expect(isSamsungInternet(IPHONE)).toBe(false);
    });
});

describe('galleryAccept', () => {
    it('asks for any image in place of a list of image types', () => {
        expect(galleryAccept(PHOTO_ACCEPT)).toBe('image/*');
        expect(galleryAccept(ICON_ACCEPT)).toBe('image/*');
    });

    it('asks for any image or video in place of a list with both', () => {
        expect(galleryAccept('image/jpeg, image/png,video/mp4')).toBe('image/*,video/*');
        expect(galleryAccept('image/*,video/*')).toBe('image/*,video/*');
    });

    it('leaves a list with other files as it is', () => {
        expect(galleryAccept('image/png,application/pdf')).toBe('image/png,application/pdf');
        expect(galleryAccept('.woff2,font/woff2')).toBe('.woff2,font/woff2');
        expect(galleryAccept('')).toBe('');
    });
});

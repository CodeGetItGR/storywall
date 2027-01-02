import { renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { useHeldSlotTones } from '@/hooks/useHeldSlotTones';
import type { PhotoTone } from '@/lib/invitation/photoContrast';
import { readPhotoTone, requestPhotoTone, resetPhotoTones } from '@/lib/invitation/photoToneStore';
import { SAMPLE_THEME } from '@/lib/invitation/samples';

const LIGHT: PhotoTone = { mean: 0.8, dark: 0.7, light: 0.9 };
const DARK: PhotoTone = { mean: 0.1, dark: 0.08, light: 0.12 };
const media = (id: string) => `https://storage.test/${id}`;

const picture = (desktop?: string, mobile?: string) => ({
    mode: 'cover' as const,
    stableRepeat: false,
    ...(desktop && { desktop: { mediaId: desktop } }),
    ...(mobile && { mobile: { mediaId: mobile } }),
});
const withTop = (top: ReturnType<typeof picture>) => ({ ...SAMPLE_THEME, backgrounds: { top, content: picture('page', 'page-m'), extra: picture() } });
const stored = { theme: withTop(picture('top', 'top-m')), slotTones: { top: LIGHT, content: LIGHT, extra: null } };
const held = (top: ReturnType<typeof picture>) => renderHook(() => useHeldSlotTones(stored, withTop(top), media)).result.current;

// The file was measured as the admin uploaded it.
async function uploaded(id: string, tone: PhotoTone) {
    requestPhotoTone(media(id), async () => tone);
    await vi.waitFor(() => expect(readPhotoTone(media(id))).toBe(tone));
}

// The storage host refuses the browser, as on the site.
beforeEach(() => {
    vi.stubGlobal('fetch', vi.fn(async () => Promise.reject(new TypeError('Refused to connect'))));
});

afterEach(() => {
    resetPhotoTones();
    vi.unstubAllGlobals();
});

describe('useHeldSlotTones', () => {
    it("has the server's tones for the stored pictures, and asks for none of them", () => {
        expect(held(picture('top', 'top-m'))).toEqual({ top: LIGHT, content: LIGHT, extra: null });
        // Another way to lay the same pictures.
        expect(held({ ...picture('top', 'top-m'), stableRepeat: true }).top).toBe(LIGHT);
        expect(fetch).not.toHaveBeenCalled();
    });

    it("takes an unsaved picture's own tone, not the one of the picture it replaced", async () => {
        await uploaded('new', DARK);
        await uploaded('new-m', DARK);
        expect(held(picture('new', 'new-m'))).toEqual({ top: DARK, content: LIGHT, extra: null });
        expect(fetch).not.toHaveBeenCalled();
    });

    it('spans both where only the desktop picture is new', async () => {
        await uploaded('new', DARK);
        expect(held(picture('new', 'top-m')).top).toMatchObject({ dark: DARK.dark, light: LIGHT.light });
    });

    it('has none for a background without pictures', () => {
        expect(held(picture()).top).toBeNull();
    });
});

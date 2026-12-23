import { readFileSync } from 'node:fs';

import { act, renderHook } from '@testing-library/react';
import { renderToString } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { PhotoTextTint } from '@/components/saveMyDate/invitation/PhotoTextTint';
import { useThemeSlotTones } from '@/hooks/useThemeSlotTones';
import { newFeedBlock } from '@/lib/feedLayout';
import { MEASURED_THEMES } from '@/lib/invitation/__fixtures__/themeSlotTones';
import { colorLuminance, contrastRatio, photoTextTint, type PhotoTone, srgbToLinear } from '@/lib/invitation/photoContrast';
import { readPhotoTone, requestPhotoTone, resetPhotoTones } from '@/lib/invitation/photoToneStore';
import {
    buildRenderContext,
    type RenderContext,
    sectionPhotoTint,
    sectionShell,
    sectionTextCtx,
    type SlotTones,
    textStyleCss,
    type ThemeSlot,
} from '@/lib/invitation/render';
import { SAMPLE_DOCUMENT, SAMPLE_SECTIONS, SAMPLE_THEME } from '@/lib/invitation/samples';
import type { InvitationSection } from '@/lib/invitation/sections';

const media = (id: string) => `https://storage.test/${id}`;
const pictures = (slot: ThemeSlot) => ({ mode: 'cover' as const, stableRepeat: false, desktop: { mediaId: slot }, mobile: { mediaId: `${slot}-mobile` } });
const theme = { ...SAMPLE_THEME, backgrounds: { top: pictures('top'), content: pictures('content'), extra: pictures('extra') } };
const LIGHT: PhotoTone = { mean: 0.8, dark: 0.7, light: 0.9 };
const DARK: PhotoTone = { mean: 0.1, dark: 0.08, light: 0.12 };

// A phone, and a storage host that refuses the browser, as on the site.
beforeEach(() => {
    vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener: () => {}, removeEventListener: () => {} }));
    vi.stubGlobal('fetch', vi.fn(async () => Promise.reject(new TypeError('Refused to connect'))));
});

afterEach(() => {
    resetPhotoTones();
    vi.unstubAllGlobals();
});

const tonesOf = (page: PhotoTone | null | undefined, slots: SlotTones | null | undefined, enabled = true) => renderHook(() => useThemeSlotTones(theme, media, enabled, page, slots));

describe('useThemeSlotTones', () => {
    it("has the server's tones on the first render, and doesn't ask for the pictures", () => {
        const slots = { top: LIGHT, content: DARK, extra: DARK };
        const { result } = tonesOf(null, slots);
        expect(result.current).toEqual({ slotTone: slots, measuring: false });
        expect(fetch).not.toHaveBeenCalled();
    });

    it("measures only the backgrounds the server hasn't", async () => {
        requestPhotoTone(media('extra-mobile'), async () => DARK);
        await vi.waitFor(() => expect(readPhotoTone(media('extra-mobile'))).toBe(DARK));
        const { result } = tonesOf(LIGHT, { top: LIGHT, content: null, extra: null });
        expect(result.current.slotTone).toEqual({ top: LIGHT, content: LIGHT, extra: DARK });
        expect(fetch).not.toHaveBeenCalled();
    });

    it('has the page picture alone from a backend without the three, once the browser gives up', async () => {
        const { result } = tonesOf(DARK, undefined);
        expect(result.current.measuring).toBe(true);
        await act(async () => {});
        expect(result.current).toEqual({ slotTone: { top: null, content: DARK, extra: null }, measuring: false });
    });

    it('asks for nothing off the theme look', () => {
        tonesOf(null, null, false);
        expect(fetch).not.toHaveBeenCalled();
    });
});

const linear = (value: number) => (value <= 0.0031308 ? value * 12.92 : 1.055 * Math.pow(value, 1 / 2.4) - 0.055);

// The least contrast text has on a picture, under the tint the section draws over it.
function leastContrast(tone: PhotoTone, color: string, tint: ReturnType<typeof photoTextTint>): number {
    const under = (value: number) => (tint ? srgbToLinear(linear(value) * (1 - tint.alpha) + (tint.color === 'light' ? tint.alpha : 0)) : value);
    return Math.min(...[tone.dark, tone.light].map((value) => contrastRatio(under(value), colorLuminance(color)!)));
}

describe("text on the staging themes' backgrounds, on the server's tones alone", () => {
    const cases = MEASURED_THEMES.flatMap(({ name, colors, slotTones, written }) =>
        (['top', 'content', 'extra'] as const).flatMap((slot) => (slotTones[slot] ? [{ name, slot, colors, slotTones, written: written[slot] }] : [])),
    );

    it('covers every background with a picture', () => {
        expect(MEASURED_THEMES).toHaveLength(9);
        expect(cases).toHaveLength(23);
    });

    it.each(cases)('$name, $slot: every text reads', ({ slot, colors, slotTones, written }) => {
        const { result } = tonesOf(null, slotTones);
        const base = buildRenderContext(SAMPLE_DOCUMENT, { ...theme, colors: { ...theme.colors, ...colors } }, media);
        const section = { ...SAMPLE_SECTIONS.faq, textStyles: {}, style: { ...SAMPLE_SECTIONS.faq.style, background: { kind: 'theme', slot: 'auto' }, textContrast: 'auto' } } as InvitationSection;
        const autoSlots = new Map<string, ThemeSlot>([[section.id, slot]]);
        const tone = slotTones[slot]!;
        // With and without a colour the theme writes in there: some themes leave a background unused.
        for (const slotText of [{}, ...written.map((color) => ({ [slot]: color }))]) {
            const ctx: RenderContext = { ...base, themeLook: { autoSlots, slotText, ...result.current } };
            const needed = sectionPhotoTint(section, 1, ctx);
            if (needed) expect(needed.tone).toBe(tone);
            const tint = needed ? photoTextTint(needed.tone!, needed.textColor) : null;
            const own = [...written, colors.primary, colors.text].map(
                (color) => textStyleCss({ color }, { role: 'title', contrast: 'normal' }, sectionTextCtx(section, 1, ctx)).color as string,
            );
            const plain = tint?.text === 'light' ? '#FFFFFF' : (sectionShell(section, 1, ctx).style.color as string);
            for (const color of [plain, ...own]) expect(leastContrast(tone, color, tint)).toBeGreaterThanOrEqual(4.5);
        }
        expect(fetch).not.toHaveBeenCalledWith(expect.stringMatching(new RegExp(`/${slot}(-mobile)?$`)), expect.anything());
    });

    // The RSVP form (invitationRsvp.css) takes the section's text and goes a little further from the background.
    const rsvpCss = readFileSync('components/feed/rsvp/invitationRsvp.css', 'utf8');
    const kept = (selector: string) => Number(rsvpCss.split(`${selector} .smd-invitation.feed-rsvp {`)[1]?.match(/--rsvp-ink: color-mix\(in srgb, var\(--site-text\) (\d+)%/)?.[1]) / 100;
    const mixed = (color: string, share: number, end: 0 | 255) =>
        `#${[1, 3, 5].map((at) => Math.round(parseInt(color.slice(at, at + 2), 16) * share + end * (1 - share)).toString(16).padStart(2, '0')).join('')}`;

    it.each(cases)('$name, $slot: the RSVP form reads', ({ slot, colors, slotTones, written }) => {
        const { result } = tonesOf(null, slotTones);
        const base = buildRenderContext(SAMPLE_DOCUMENT, { ...theme, colors: { ...theme.colors, ...colors } }, media);
        const section = newFeedBlock('feedRsvp');
        for (const slotText of [{}, ...written.map((color) => ({ [slot]: color }))]) {
            const ctx: RenderContext = { ...base, themeLook: { autoSlots: new Map([[section.id, slot]]), slotText, ...result.current } };
            const shell = sectionShell(section, 1, ctx);
            const needed = sectionPhotoTint(section, 1, ctx);
            const tint = needed ? photoTextTint(needed.tone!, needed.textColor) : null;
            const text = tint?.text === 'light' ? '#FFFFFF' : (shell.style.color as string);
            const ink = shell.className.includes('smd-light-text') ? mixed(text, kept('.feed-themed .smd-light-text'), 255) : mixed(text, kept('\n.feed-themed'), 0);
            for (const color of [text, ink]) expect(leastContrast(slotTones[slot]!, color, tint)).toBeGreaterThanOrEqual(4.5);
        }
    });

    it('draws the soft dark layer in the server markup where no shade reads', () => {
        const extra = MEASURED_THEMES.find(({ name }) => name === 'Γάμος 003')!.slotTones.extra!;
        const html = renderToString(<PhotoTextTint photos={{ desktop: media('extra'), mobile: media('extra-mobile') }} textColor="#FFFFFF" tone={extra} />);
        expect(html).toContain('smd-photo-tint');
        expect(html).not.toContain('pending');
    });
});

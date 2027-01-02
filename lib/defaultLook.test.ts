import { existsSync, statSync } from 'node:fs';
import { join } from 'node:path';

import { describe, expect, it } from 'vitest';

import type { EventDetailResponseDto, EventThemeDto } from '@/lib/api/types';
import { contrastRatio } from '@/lib/contrast';
import { DEFAULT_LOOKS, type DefaultLookEvent, defaultLookFor, defaultLookOf } from '@/lib/defaultLook';
import { defaultFeedLayout } from '@/lib/feedLayout';
import { EVERY_SECTION_SINCE } from '@/lib/feedStarterSections';
import { themeDesignSchema } from '@/lib/invitation/theme';
import el from '@/messages/el.json';
import en from '@/messages/en.json';

const looks = Object.values(DEFAULT_LOOKS);
const file = (url: string) => join(process.cwd(), 'public', url);
const KB = 1024;

describe('defaultLookOf', () => {
    it.each([
        ['WEDDING', 'wedding'],
        ['BAPTISM', 'baptism'],
        ['BIRTHDAY', 'birthday'],
        ['GRADUATION', 'graduation'],
        ['BABY_SHOWER', 'babyShower'],
        ['GENDER_REVEAL', 'genderReveal'],
        ['PRIVATE_PARTY', 'evening'],
        ['SOCIAL_EVENT', 'evening'],
        ['REUNION', 'evening'],
        ['SOMETHING_NEW', 'evening'],
        [null, 'evening'],
    ])('gives %s its look', (type, id) => {
        expect(defaultLookOf(type).id).toBe(id);
    });
});

describe.each(looks.map((look) => [look.id, look] as const))('the %s look', (_, look) => {
    it('is a design a theme could have', () => {
        expect(themeDesignSchema.safeParse(look.theme).error).toBeUndefined();
    });

    it('has its pictures, small enough for a phone', () => {
        expect(existsSync(file(look.view))).toBe(true);
        expect(statSync(file(look.view)).size).toBeLessThanOrEqual(200 * KB);
        const places = [look.theme.art.ceremonyIcon, look.theme.art.receptionIcon, look.theme.art.welcomeIcon].map((art) =>
            look.media(art?.image.mediaId ?? ''),
        );
        expect(new Set(places).size).toBe(3);
        for (const place of places) {
            expect(existsSync(file(place ?? 'missing'))).toBe(true);
            expect(statSync(file(place!)).size).toBeLessThanOrEqual(60 * KB);
        }
    });

    it('has text that reads on white, on its band and on its tint', () => {
        const { text, secondary, buttonBg, buttonText } = look.theme.colors;
        for (const surface of ['#ffffff', secondary, look.tint]) expect(contrastRatio(text, surface)).toBeGreaterThanOrEqual(4.5);
        expect(contrastRatio(buttonText!, buttonBg!)).toBeGreaterThanOrEqual(4.5);
    });

    it('describes its view in both languages', () => {
        expect(el.InvitationRenderer.defaultLookAlt[look.id]).toBeTruthy();
        expect(en.InvitationRenderer.defaultLookAlt[look.id]).toBeTruthy();
    });
});

describe('defaultLookFor', () => {
    const event = {
        eventType: 'WEDDING',
        createdAt: EVERY_SECTION_SINCE,
        modules: [{ moduleKey: 'save_my_date', isAvailable: true }],
        theme: null,
    } as unknown as EventDetailResponseDto & DefaultLookEvent;
    const document = defaultFeedLayout();
    const wall = { presetKey: 'x' } as EventThemeDto;

    it('is for a new invitation with no theme', () => {
        expect(defaultLookFor(event, document)?.id).toBe('wedding');
    });

    it.each([
        ['an older event', { ...event, createdAt: '2026-12-01T10:00:00Z' }, document],
        ['an event without Save my date', { ...event, modules: [] }, document],
        ["one of the app's other themes", { ...event, theme: wall }, document],
        ['a Save my date theme', event, { ...document, themeId: 'olive' }],
        ["the host's page colour", event, { ...document, overrides: { backgroundColor: '#F5E6D3' } }],
    ])('leaves %s alone', (_, given, layout) => {
        expect(defaultLookFor(given, layout)).toBeNull();
    });

    it('follows the theme edit mode is trying on', () => {
        expect(defaultLookFor(event, document, wall)).toBeNull();
        expect(defaultLookFor({ ...event, theme: wall }, document, null)?.id).toBe('wedding');
    });
});

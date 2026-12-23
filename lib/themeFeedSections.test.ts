import { describe, expect, it } from 'vitest';

import { adminTheme, STAGING_THEMES } from '@/lib/__fixtures__/stagingThemes';
import { adminThemePublicDto } from '@/lib/adminInvitationThemes';
import { FEED_ADD_TYPES, feedAddList } from '@/lib/feedAddList';
import { defaultFeedLayout } from '@/lib/feedLayout';
import { everySection } from '@/lib/feedStarterSections';
import { planFeedThemeSwitch } from '@/lib/feedThemes';
import { invitationDocumentSchema } from '@/lib/invitation/document';
import { createSection, NO_COPY } from '@/lib/invitation/newSection';
import { SAMPLE_SECTIONS } from '@/lib/invitation/samples';
import { readThemePreview } from '@/lib/invitation/themePreview';
import { DESIGN_DATA_KEYS } from '@/lib/invitation/themeSwitch';
import { readThemeFeed, themeFeedEvent } from '@/lib/themeFeed';
import { themeFeedStart } from '@/lib/themeFeedSections';

const EVENT_TYPES = ['WEDDING', 'BAPTISM', 'BIRTHDAY', 'BABY_SHOWER', 'GENDER_REVEAL', 'GRADUATION'];

describe('themeFeedStart', () => {
    it.each(EVENT_TYPES)('has every section a %s feed can have', (eventType) => {
        const start = themeFeedStart(eventType);
        const offered = feedAddList({ sections: [] }, eventType, []).filter((type) => type !== 'photo' && type !== 'blank');
        const types = start.sections.map((section) => section.type);
        expect(types).toEqual(['feedCover', 'feedDetails', ...offered, 'feedRsvp']);
        expect(() => invitationDocumentSchema.parse(start)).not.toThrow();
        expect(themeFeedStart(eventType)).toEqual(start);
    });

    it.each(EVENT_TYPES)("keeps the samples' pictures out of %s", (eventType) => {
        expect(JSON.stringify(themeFeedStart(eventType))).not.toMatch(/mediaId|assetId/);
    });

    it('fills each section with its sample, in the look of a new section', () => {
        const sections = themeFeedStart('WEDDING').sections;
        const names = sections.find((section) => section.type === 'coupleNames');
        expect(names?.data).toEqual(SAMPLE_SECTIONS.coupleNames.data);
        for (const section of sections.filter((item) => (FEED_ADD_TYPES as readonly string[]).includes(item.type))) {
            const made = createSection(section.type as (typeof FEED_ADD_TYPES)[number], 'WEDDING').data as Record<string, unknown>;
            for (const key of DESIGN_DATA_KEYS) expect((section.data as Record<string, unknown>)[key]).toEqual(made[key]);
        }
    });

    it('puts the sample graduates on the cover of a graduation only', () => {
        const cover = (eventType: string) => themeFeedStart(eventType).sections[0].data;
        expect(cover('GRADUATION')).toMatchObject({ graduates: [{ name: 'Μαρία' }, { name: 'Νίκος' }] });
        expect(cover('BIRTHDAY')).toEqual({});
    });
});

describe.each(STAGING_THEMES)('%s saved exactly as it opened', (_name, theme) => {
    it('gives a host the same page as without a feed version', () => {
        const dto = adminTheme(theme);
        const opened = readThemeFeed(dto, themeFeedStart(theme.eventType)).layout.document;
        const host = defaultFeedLayout({ sections: everySection(themeFeedEvent(theme.eventType, ''), NO_COPY) });
        const target = { ...readThemePreview(adminThemePublicDto(dto)), imageIds: new Set(theme.imageIds), newEvent: true };
        expect(planFeedThemeSwitch(host, { ...target, feedDocument: opened }, new Set())).toEqual(planFeedThemeSwitch(host, target, new Set()));
    });
});

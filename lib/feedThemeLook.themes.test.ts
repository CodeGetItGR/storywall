import { describe, expect, it } from 'vitest';

import { storyEvent, storyModules } from '@/.storybook/fixtures';
import { STAGING_THEMES } from '@/lib/__fixtures__/stagingThemes';
import { defaultFeedLayout } from '@/lib/feedLayout';
import { everySection } from '@/lib/feedStarterSections';
import { resolveAutoSlots } from '@/lib/feedThemeLook';
import { planFeedThemeSwitch } from '@/lib/feedThemes';
import { sectionCopy } from '@/lib/invitation/__fixtures__/sectionStart';
import { type RenderContext, sectionBackground } from '@/lib/invitation/render';
import type { InvitationSection } from '@/lib/invitation/sections';
import { type InvitationThemePublicDto, readFeedVersion, readThemePreview } from '@/lib/invitation/themePreview';

// Every invitation with up to two of its sections left out.
function shortened(sections: readonly InvitationSection[]): InvitationSection[][] {
    const all = sections.map((_, index) => index);
    return all.flatMap((a) => all.filter((b) => b >= a).map((b) => sections.filter((_, index) => index !== a && index !== b)));
}

describe("the staging themes' backgrounds", () => {
    it.each(STAGING_THEMES)('%s never repeats a picture in neighbouring sections', (_, stored) => {
        const assetUrls = Object.fromEntries(stored.imageIds.map((id) => [id, `/${id}`]));
        const dto = { ...stored, assetUrls } as unknown as InvitationThemePublicDto;
        const preview = readThemePreview(dto);
        const event = storyEvent({
            eventType: stored.eventType as 'WEDDING',
            createdAt: '2027-01-10T10:00:00Z',
            modules: storyModules(['save_my_date', 'rsvp', 'schedule', 'wishlist', 'wishbook', 'gallery']),
        });
        const shown = everySection(event, sectionCopy('el')).map((section) => ({ ...section, visible: true }));
        const layout = defaultFeedLayout({ promptText: '', sections: shown });
        const document = planFeedThemeSwitch(layout, { ...preview, imageIds: new Set(stored.imageIds), feedDocument: readFeedVersion(dto) }, new Set());
        const sections = document.sections.filter((section) => section.visible && section.type !== 'footer');
        expect(sections.length).toBeGreaterThan(5);

        const repeats = new Set<string>();
        for (const drawn of shortened(sections)) {
            const ctx = { theme: preview.theme, media: preview.media, themeLook: { autoSlots: resolveAutoSlots(drawn, preview.theme), slotText: {} } } as unknown as RenderContext;
            const pictures = drawn.map((section, index) => (sectionBackground(section, index, ctx).style as Record<string, string>)['--smd-bg-desktop']);
            pictures.forEach((picture, index) => {
                if (index > 0 && picture && picture === pictures[index - 1]) repeats.add(`${drawn[index - 1].type} > ${drawn[index].type}`);
            });
        }
        expect([...repeats]).toEqual([]);
    });
});

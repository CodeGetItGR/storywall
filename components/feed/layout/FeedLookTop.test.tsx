import { cleanup, render, screen } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { FeedLookTop } from '@/components/feed/layout/FeedLookTop';
import type { FeedTopView } from '@/hooks/useFeedTop';
import { defaultFeedLayout, wallThemeDesign } from '@/lib/feedLayout';
import { buildRenderContext } from '@/lib/invitation/render';
import { SAMPLE_SECTIONS } from '@/lib/invitation/samples';
import type { InvitationSection } from '@/lib/invitation/sections';
import en from '@/messages/en.json';

vi.mock('@/components/saveMyDate/invitation/invitationFonts', () => ({ INVITATION_FONT_CLASSES: 'fonts' }));

afterEach(cleanup);

const sections = defaultFeedLayout().sections;
const cover = sections.find((section) => section.type === 'feedCover')!;
const rsvp = sections.find((section) => section.type === 'feedRsvp')!;
const styled = (section: InvitationSection, id: string) =>
    ({ ...section, id, style: { ...section.style, background: { kind: 'color', color: '#20302a' } } }) as InvitationSection;

// The invitation with these sections after the cover, on the app's own theme.
function draw(...middle: InvitationSection[]) {
    const layout = { ...defaultFeedLayout(), sections: [cover, ...middle] };
    const ctx = { ...buildRenderContext(layout, wallThemeDesign(null), () => undefined), ownBackgrounds: true };
    const view = {
        look: true,
        lang: 'en',
        fontFaces: '',
        ctx,
        pageCtx: ctx,
        themeId: layout.themeId,
        sections: layout.sections,
        frame: { cover, middle, rsvp: null, feed: [] },
        defaultLook: null,
    } as unknown as FeedTopView;
    render(
        <NextIntlClientProvider locale="en" messages={en}>
            <FeedLookTop view={view} mode="invitation" cover={<p>cover</p>} stories={null} rsvp={<p>rsvp form</p>} endLine={<p>made with</p>} />
        </NextIntlClientProvider>,
    );
    return screen.getByText('made with');
}

describe("the invitation's closing line", () => {
    it.each(['faq', 'dressCode', 'coupleContact', 'blank'] as const)("sits in the last section's own box, after its content (%s)", (type) => {
        const section = styled(SAMPLE_SECTIONS[type] as InvitationSection, 'last');
        const line = draw(rsvp, section);
        const box = document.querySelector('section[data-section-id="last"]')!;
        expect(box).toContainElement(line);
        const content = box.querySelector('.section-inner')!;
        expect(content.contains(line)).toBe(false);
        expect(Boolean(content.compareDocumentPosition(line) & Node.DOCUMENT_POSITION_FOLLOWING)).toBe(true);
    });

    it("sits in the box of one of the feed's own blocks too", () => {
        const line = draw(styled(rsvp, 'last'));
        const box = document.querySelector('section[data-section-id="last"]')!;
        expect(box).toContainElement(line);
        expect(box).toContainElement(screen.getByText('rsvp form'));
    });

    // invitation.css styles every link and paragraph inside it; the line keeps the app's own.
    it("is shielded from the invitation's element styles", () => {
        expect(draw(styled(SAMPLE_SECTIONS.faq as InvitationSection, 'last')).closest('.feed-native')).toBeTruthy();
    });
});

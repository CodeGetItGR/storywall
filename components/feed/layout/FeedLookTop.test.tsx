import { cleanup, render, screen } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { FeedLookTop } from '@/components/feed/layout/FeedLookTop';
import type { FeedTopView } from '@/hooks/useFeedTop';
import { defaultFeedLayout, wallThemeDesign } from '@/lib/feedLayout';
import type { FeedPageMode } from '@/lib/feedMode';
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

describe("a theme's band on the cover's bottom edge", () => {
    const BAND = { id: 'band', name: 'Flowers', desktop: { mediaId: 'm-band' } };
    const withBand = (section: InvitationSection) =>
        ({ ...section, style: { ...section.style, transition: { assetId: 'band', edge: 'bottom' } } }) as InvitationSection;

    function drawTop(mode: FeedPageMode | undefined, top: InvitationSection, middle: InvitationSection[] = []) {
        const layout = { ...defaultFeedLayout(), sections: [top, ...middle] };
        const theme = { ...wallThemeDesign(null), transitions: [BAND] };
        const ctx = { ...buildRenderContext(layout, theme, (id) => (id === 'm-band' ? '/band.png' : undefined)), ownBackgrounds: true };
        const frame = { cover: top, middle, rsvp: null, feed: [] };
        const view = {
            look: true,
            lang: 'en',
            fontFaces: '',
            ctx,
            pageCtx: ctx,
            themeId: layout.themeId,
            sections: layout.sections,
            frame,
            defaultLook: null,
        };
        render(
            <NextIntlClientProvider locale="en" messages={en}>
                <FeedLookTop view={view as unknown as FeedTopView} mode={mode} cover={<h1>Μαρία</h1>} stories={null} rsvp={<p>rsvp form</p>} />
            </NextIntlClientProvider>,
        );
        return document.querySelectorAll('.wedart-section-transition').length;
    }

    // It lay over the event's name and the shortcuts under it (owner, 2026-12-28).
    it.each(['feed', 'single', undefined] as const)('is left out where the shortcuts follow the cover (%s)', (mode) => {
        expect(drawTop(mode, withBand(cover))).toBe(0);
        expect(screen.getByRole('heading', { name: 'Μαρία' })).toBeInTheDocument();
    });

    it('stays on the invitation', () => {
        expect(drawTop('invitation', withBand(cover))).toBe(1);
    });

    it("leaves the other blocks' bands alone", () => {
        expect(drawTop('single', cover, [withBand(styled(rsvp, 'reply'))])).toBe(1);
    });
});

// feedLayout.css spaces a block by the first class and hides an empty one by the second.
it("a block after the cover has both of the feed block's classes", () => {
    draw(styled(rsvp, 'reply'));
    expect(document.querySelector('section[data-section-id="reply"]')).toHaveClass('section', 'feed-block', 'feed-block-hides-empty');
});

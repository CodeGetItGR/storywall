import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import type { ReactNode } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { type FeedAddItem, FeedAddSectionSheet } from '@/components/feed/edit/FeedAddSectionSheet';
import { useFeedInvitationAddItems } from '@/hooks/useFeedInvitationAddItems';
import type { usePricedExtras } from '@/hooks/usePricedExtras';
import { defaultFeedLayout, wallThemeDesign } from '@/lib/feedLayout';
import { buildFeedSectionPreviews } from '@/lib/feedSectionPreview';
import type { AddedElementKind } from '@/lib/invitation/addedElements';
import type { NewSectionType } from '@/lib/invitation/newSection';
import type { FeedModeSectionType } from '@/lib/invitation/sections';
import en from '@/messages/en.json';

// next/font only works when Next compiles the file.
vi.mock('@/components/saveMyDate/invitation/invitationFonts', () => ({ INVITATION_FONT_CLASSES: '' }));

afterEach(cleanup);

const previews = (types: NewSectionType[]) =>
    buildFeedSectionPreviews({
        types,
        document: defaultFeedLayout(),
        theme: wallThemeDesign(null),
        media: () => undefined,
        eventType: 'WEDDING',
        samples: null,
        fonts: [],
        locale: 'en',
    });

function renderSheet({
    types,
    tiles = null,
    elementKinds = [],
    extras,
}: {
    types: NewSectionType[];
    tiles?: ReactNode | null;
    elementKinds?: AddedElementKind[];
    extras?: ReturnType<typeof usePricedExtras>;
}) {
    const on = { onAdd: vi.fn(), onClose: vi.fn(), onAddElement: vi.fn() };
    const Sheet = () => (
        <FeedAddSectionSheet
            kind="invitation"
            open
            items={useFeedInvitationAddItems(previews(types), 'WEDDING')}
            tiles={tiles}
            elementKinds={elementKinds}
            extras={extras}
            {...on}
        />
    );
    render(
        <NextIntlClientProvider locale="en" messages={en}>
            <QueryClientProvider client={new QueryClient()}>
                <Sheet />
            </QueryClientProvider>
        </NextIntlClientProvider>,
    );
    return on;
}

function renderFeedSheet(items: FeedAddItem<FeedModeSectionType>[]) {
    const on = { onAdd: vi.fn(), onClose: vi.fn() };
    render(
        <NextIntlClientProvider locale="en" messages={en}>
            <FeedAddSectionSheet kind="feed" open items={items} tiles={null} {...on} />
        </NextIntlClientProvider>,
    );
    return on;
}

const names = en.InvitationEditor.sectionNames;

describe('FeedAddSectionSheet', () => {
    it('shows the intro and one row per section, by name', () => {
        renderSheet({ types: ['invitation', 'faq'] });
        expect(screen.getByText(en.FeedEditor.addIntro)).toBeTruthy();
        expect(screen.getByRole('button', { name: names.invitation })).toBeTruthy();
        expect(screen.getByRole('button', { name: names.faq })).toBeTruthy();
    });

    it('names the schedule after the event type', () => {
        renderSheet({ types: ['program'] });
        expect(screen.getByRole('button', { name: names.programWedding })).toBeTruthy();
    });

    it('adds the section when its row is tapped', () => {
        const on = renderSheet({ types: ['faq'] });
        fireEvent.click(screen.getByRole('button', { name: names.faq }));
        expect(on.onAdd).toHaveBeenCalledWith('faq');
    });

    it('opens a preview from the eye, without adding', async () => {
        const on = renderSheet({ types: ['faq'] });
        fireEvent.click(screen.getByRole('button', { name: `${en.InvitationEditor.preview}: ${names.faq}` }));
        expect(await screen.findByRole('dialog', { name: names.faq })).toBeTruthy();
        expect(on.onAdd).not.toHaveBeenCalled();
    });

    it('draws empty tiles in the preview of a gallery with no photos', async () => {
        renderSheet({ types: ['gallery'] });
        fireEvent.click(screen.getByRole('button', { name: `${en.InvitationEditor.preview}: ${names.gallery}` }));
        const dialog = await screen.findByRole('dialog', { name: names.gallery });
        expect(dialog.querySelector('[data-testid="feed-gallery-placeholder"]')).toBeTruthy();
    });

    it('shows Premium with its tiles', () => {
        renderSheet({ types: ['faq'], tiles: <span>tiles</span> });
        expect(screen.getByRole('heading', { name: en.FeedEditor.premium })).toBeTruthy();
        expect(screen.getByText('tiles')).toBeTruthy();
    });

    it('lists the extras with a price under a heading that the free tools stay out of', () => {
        const onPick = vi.fn();
        const qr = {
            id: 'qr',
            name: 'QR photos',
            icon: '/icons/modules/gallery.svg',
            tag: '+44€',
            checked: false,
            isLocked: false,
            href: null,
        } as const;
        renderSheet({ types: [], tiles: <span>tiles</span>, extras: { heading: en.PricedExtras.heading, items: [qr], total: null, onPick } });
        const headings = screen.getAllByRole('heading', { level: 3 });
        expect(headings.map((heading) => heading.textContent)).toEqual([en.PricedExtras.heading]);
        const row = screen.getByRole('checkbox', { name: 'QR photos, +44€' });
        expect(screen.getByText('tiles').compareDocumentPosition(headings[0])).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
        expect(headings[0].compareDocumentPosition(row)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
        fireEvent.click(row);
        expect(onPick).toHaveBeenCalledWith('qr');
        cleanup();
        renderSheet({ types: [], extras: { heading: en.PricedExtras.heading, items: [qr], total: null, onPick } });
        expect(screen.queryByText(en.InvitationEditor.sections.nothingToAdd)).toBeNull();
    });

    it('is as it was where no extra has a price', () => {
        renderSheet({ types: [], tiles: <span>tiles</span>, extras: { heading: en.PricedExtras.heading, items: [], total: null, onPick: vi.fn() } });
        expect(screen.getByRole('heading', { name: en.FeedEditor.premium })).toBeTruthy();
        expect(screen.queryByRole('heading', { name: en.PricedExtras.heading })).toBeNull();
    });

    it('says when there is nothing to add', () => {
        renderSheet({ types: [] });
        expect(screen.getByText(en.InvitationEditor.sections.nothingToAdd)).toBeTruthy();
    });

    it('says nothing of that while tiles are left', () => {
        renderSheet({ types: [], tiles: <span>tiles</span> });
        expect(screen.queryByText(en.InvitationEditor.sections.nothingToAdd)).toBeNull();
    });

    it('adds a spacer or a link button to the block above (KAN-336, KAN-337)', () => {
        const on = renderSheet({ types: ['faq'], elementKinds: ['spacer', 'link'] });
        fireEvent.click(screen.getByRole('button', { name: en.InvitationEditor.sections.addSpacer }));
        expect(on.onAddElement).toHaveBeenCalledWith('spacer');
        fireEvent.click(screen.getByRole('button', { name: en.InvitationEditor.sections.addLink }));
        expect(on.onAddElement).toHaveBeenCalledWith('link');
        expect(on.onAdd).not.toHaveBeenCalled();
    });

    it('draws the spacer and link button as rows with their gradient icons, and no eye', () => {
        renderSheet({ types: ['faq'], elementKinds: ['spacer', 'link'] });
        expect(screen.getByAltText(en.InvitationEditor.sections.addSpacer).getAttribute('src')).toBe('/icons/sections/spacer.svg');
        expect(screen.getByAltText(en.InvitationEditor.sections.addLink).getAttribute('src')).toBe('/icons/sections/link.svg');
        expect(screen.queryByRole('button', { name: `${en.InvitationEditor.preview}: ${en.InvitationEditor.sections.addSpacer}` })).toBeNull();
    });

    it('offers no spacer or link without a block above', () => {
        renderSheet({ types: ['faq'] });
        expect(screen.queryByRole('button', { name: en.InvitationEditor.sections.addSpacer })).toBeNull();
    });
});

describe('FeedAddSectionSheet in Feed mode', () => {
    const prompt: FeedAddItem<FeedModeSectionType> = { type: 'feedPrompt', name: names.feedPrompt, picture: <span>live</span> };

    it('lists only the feed sections, with no intro and no Premium', () => {
        renderFeedSheet([prompt]);
        expect(screen.getByRole('button', { name: names.feedPrompt })).toBeTruthy();
        expect(screen.getByAltText(names.feedPrompt).getAttribute('src')).toBe('/icons/sections/feedPrompt.svg');
        expect(screen.queryByText(en.FeedEditor.addIntro)).toBeNull();
        expect(screen.queryByRole('heading', { name: en.FeedEditor.premium })).toBeNull();
    });

    it('adds a section from its row', () => {
        const on = renderFeedSheet([prompt]);
        fireEvent.click(screen.getByRole('button', { name: names.feedPrompt }));
        expect(on.onAdd).toHaveBeenCalledWith('feedPrompt');
    });

    it('opens its live picture from the eye, without adding', async () => {
        const on = renderFeedSheet([prompt]);
        fireEvent.click(screen.getByRole('button', { name: `${en.InvitationEditor.preview}: ${names.feedPrompt}` }));
        expect(await screen.findByRole('dialog', { name: names.feedPrompt })).toBeTruthy();
        expect(screen.getByText('live')).toBeTruthy();
        expect(on.onAdd).not.toHaveBeenCalled();
    });

    it('says when there is nothing to add', () => {
        renderFeedSheet([]);
        expect(screen.getByText(en.InvitationEditor.sections.nothingToAdd)).toBeTruthy();
    });
});

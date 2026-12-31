import { act, cleanup, fireEvent, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { storyTheme } from '@/components/admin/saveMyDate/themes/invitationThemeStoryData';
import {
    barButtons,
    blockNames,
    blockReport,
    blocks,
    closeSheet,
    editRow,
    renderFeedEditTop,
    rowButtons,
    sheetControls,
    stubServer,
    tap,
    tapBar,
} from '@/components/feed/edit/feedEditTopTestKit';
import { testEventWriter } from '@/lib/eventWriter.testUtils';
import type { FeedEditSource } from '@/lib/feedEditSource';
import { feedModuleSection } from '@/lib/feedModuleBlocks';
import { SAMPLE_SECTIONS } from '@/lib/invitation/samples';
import type { InvitationSection } from '@/lib/invitation/sections';
import { EMPTY_TRIAL_DETAILS } from '@/lib/invitationTrial/details';
import { standInEvent } from '@/lib/invitationTrial/standInEvent';
import { readThemeFeed } from '@/lib/themeFeed';
import { themeFeedStart } from '@/lib/themeFeedSections';
import en from '@/messages/en.json';

// Edit mode for a visitor with no event yet: the hosts' tools, without what needs an event or an account.

vi.mock('next/navigation', () => ({
    useRouter: () => ({ push: vi.fn(), replace: vi.fn(), prefetch: vi.fn() }),
    usePathname: () => '/',
    useSearchParams: () => new URLSearchParams(),
    useParams: () => ({}),
}));
vi.mock('@/components/saveMyDate/invitation/invitationFonts', () => ({ INVITATION_FONT_CLASSES: '' }));

const { redo, sections, sectionSettings, undo } = en.InvitationEditor;

const PUBLIC_ANSWERS = {
    '/api/invitation-themes': [{ slug: 'theme-WEDDING', name: 'WEDDING design', eventType: 'WEDDING', cardColor: null, cardThumbUrl: null }],
    '/api/invitation-fonts/files': [],
    '/api/invitation-texts': [],
    '/api/invitation-typography-presets': [],
};
// All that edit mode may ask for: it is public.
const PUBLIC = /^GET \/api\/(invitation-themes(\/[\w-]+)?|invitation-fonts\/files|invitation-texts|invitation-typography-presets)$/;

const MODULES = ['save_my_date', 'schedule', 'rsvp', 'wishlist', 'he_or_she', 'wishbook', 'gallery'];

const event = standInEvent({
    eventType: 'WEDDING',
    details: {
        ...EMPTY_TRIAL_DETAILS,
        title: 'Anna & Nikos',
        startAt: '2099-07-04T15:00:00Z',
        timezone: 'Europe/Athens',
        locationName: 'Saint Nicholas',
    },
    coverUrl: null,
    modules: MODULES,
    createdAt: '2026-12-31T10:00:00Z',
    mainSessionTitle: 'Ceremony',
});

const start = readThemeFeed(storyTheme(), themeFeedStart('WEDDING')).layout;
const kept = ['feedCover', 'invitation', 'date', 'locations', 'feedRsvp'];
const document = {
    ...start.document,
    sections: [
        ...start.document.sections.filter(({ type }) => kept.includes(type)),
        { ...SAMPLE_SECTIONS.program, id: 'program' } as InvitationSection,
        ...(['wishlist', 'wishbook', 'gallery', 'he_or_she'] as const).map((key) => feedModuleSection(key)),
    ],
};

function visitorSource(): FeedEditSource & { event: ReturnType<typeof testEventWriter> } {
    return {
        layout: { ...start, document, revision: 0 },
        save: vi.fn(async () => ({ revision: 1 })),
        isStale: () => false,
        saving: false,
        reload: async () => {},
        uploadImage: vi.fn(),
        sendPhoto: vi.fn(),
        event: testEventWriter({ saveEvent: vi.fn().mockResolvedValue(event) }),
        giftAccount: { iban: 'GR16 0110 1250 0000 0001 2300 695', accountHolder: 'Anna', bankName: 'Bank' },
        autosave: { status: 'saved', retry: vi.fn() },
    };
}

afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
    localStorage.clear();
});

describe.each([
    ['signed out', null],
    ['signed in', undefined],
])('edit mode for a visitor, %s', (_, user) => {
    it('has the tools that need no event, and asks for public things only', async () => {
        const server = stubServer(PUBLIC_ANSWERS);
        const source = visitorSource();
        const rowAction = <button type="button">Publish</button>;
        await renderFeedEditTop({ event, scope: 'visitor', source, app: { event: null, member: null, user }, rowAction });

        // No Save and no Cancel, and Publish in the preview too.
        const { help } = en.InvitationEditor.tour;
        expect(rowButtons()).toEqual([help, en.InvitationEditor.preview, 'Publish']);
        await tap(within(editRow()).getByRole('button', { name: en.InvitationEditor.preview }));
        expect(rowButtons()).toEqual([help, en.FeedEditor.edit, 'Publish']);
        await tap(within(editRow()).getByRole('button', { name: en.FeedEditor.edit }));

        expect(barButtons()).toEqual([sectionSettings.open, en.FeedEditor.themes, sections.add, undo, redo]);
        expect(blockNames()).toMatchInlineSnapshot(`
          [
            "Cover",
            "Invitation text",
            "Date",
            "Places",
            "RSVP",
            "Wedding schedule",
            "Gift account",
            "Wishbook",
            "Gallery",
            "Boy or Girl?",
          ]
        `);

        const reports: Record<string, unknown> = {};
        for (const block of blocks()) reports[block.getAttribute('aria-label') ?? ''] = await blockReport(block);
        expect(reports).toMatchInlineSnapshot(`
          {
            "Boy or Girl?": {
              "settings": null,
              "tools": "Boy | Girl | Delete | Hide section | Drag to move",
            },
            "Cover": {
              "settings": "Done | Cover photo | Couple's names",
              "tools": "",
            },
            "Date": {
              "settings": "Done | Ελληνικά | English | Add photo | Original | Vertical classic | Horizontal | Vertical numeric | Vertical bullets | Split | Triple | Calendar",
              "tools": "link: Google Calendar | link: Outlook Calendar | link: Yahoo Calendar | Apple Calendar | Delete | Hide section | Drag to move",
            },
            "Gallery": {
              "settings": null,
              "tools": "Upload the first | Delete | Hide section | Drag to move",
            },
            "Gift account": {
              "settings": null,
              "tools": "Copy IBAN | Delete | Hide section | Drag to move",
            },
            "Invitation text": {
              "settings": "Done | Add photo",
              "tools": "Delete | Hide section | Drag to move",
            },
            "Places": {
              "settings": "Done | Show the welcome place | Add photo",
              "tools": "Map | Delete | Hide section | Drag to move",
            },
            "RSVP": {
              "settings": null,
              "tools": "Submit | Delete | Hide section | Drag to move",
            },
            "Wedding schedule": {
              "settings": "Done | 18:00Ceremony | Event schedule | Add photo | Size (px) | Color | Size (px) | Color | Line width (px) | Color",
              "tools": "Delete | Hide section | Drag to move",
            },
            "Wishbook": {
              "settings": null,
              "tools": "Write a wish | Delete | Hide section | Drag to move",
            },
          }
        `);

        // No Social Feed theme and no "No theme".
        await tapBar(en.FeedEditor.themes);
        expect(sheetControls()).toMatchInlineSnapshot(`
          [
            "Done",
            "WEDDING design",
            "WEDDING design",
          ]
        `);
        await closeSheet();
        await tapBar(sections.add);
        expect(sheetControls()).toContain('Photo');
        await closeSheet();

        // A hidden section goes to the source, with nothing to press.
        expect(source.save).not.toHaveBeenCalled();
        await tap(within(blocks().at(-1)!).getByRole('button', { name: en.InvitationEditor.sections.hide }));
        expect(source.save).toHaveBeenCalledOnce();

        const pages = [...window.document.querySelectorAll('a[href]')]
            .map((link) => link.getAttribute('href'))
            .filter((href) => href?.startsWith('/'));
        expect(pages).toEqual([]);
        expect(server.asked().filter((call) => !PUBLIC.test(call))).toEqual([]);
    }, 60_000);
});

describe('what a visitor changes of the event itself', () => {
    const { eventLock } = en.InvitationEditor;
    const block = (name: string) => blocks().find((item) => item.getAttribute('aria-label') === name)!;
    const open = async () => {
        const server = stubServer(PUBLIC_ANSWERS);
        const source = visitorSource();
        await renderFeedEditTop({ event, scope: 'visitor', source, app: { event: null, member: null, user: null } });
        return { source, asked: () => server.asked().filter((call) => !PUBLIC.test(call)) };
    };

    it('opens the date in place from the schedule', async () => {
        const { source, asked } = await open();
        await tap(block('Wedding schedule'));
        await tapBar(sectionSettings.open);
        await tap(screen.getByRole('button', { name: eventLock.schedule }));
        const date = window.document.querySelector<HTMLInputElement>('input[type="date"]')!;
        expect(date.value).toBe('2099-07-04');
        fireEvent.change(date, { target: { value: '2099-08-01' } });
        await act(async () => void fireEvent.submit(date.form!));
        expect(source.event.saveEvent).toHaveBeenCalledWith(expect.objectContaining({ startAt: expect.stringMatching(/^2099-0[78]-/) }));
        expect(asked()).toEqual([]);
    });

    it('opens the place in place from its map button', async () => {
        await open();
        await tap(block('Places').querySelector('.link-button-tool')!);
        await tap(screen.getByRole('button', { name: eventLock.schedule }));
        expect(screen.getByDisplayValue('Saint Nicholas')).toBeInTheDocument();
    });
});

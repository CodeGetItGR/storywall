import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { useMemo, useState } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { storyTheme } from '@/components/admin/saveMyDate/themes/invitationThemeStoryData';
import { FeedEditTop } from '@/components/feed/edit/FeedEditTop';
import {
    barButtons,
    blockNames,
    blockReport,
    blocks,
    closeSheet,
    editRow,
    renderFeedEditTop,
    rowButtons,
    settle,
    sheetControls,
    stubServer,
    tap,
    tapBar,
    TestApp,
} from '@/components/feed/edit/feedEditTopTestKit';
import { COMBINATION_PLANS } from '@/lib/__fixtures__/eventPlans';
import { testEventWriter } from '@/lib/eventWriter.testUtils';
import type { FeedEditSource } from '@/lib/feedEditSource';
import { FEED_TOUR_SEEN_KEY } from '@/lib/feedEditTour';
import { feedModuleSection, moduleOfBlock } from '@/lib/feedModuleBlocks';
import { browserStorage, markEditorTourSeen } from '@/lib/invitation/editorTour';
import { SAMPLE_SECTIONS } from '@/lib/invitation/samples';
import type { InvitationSection } from '@/lib/invitation/sections';
import { EMPTY_TRIAL_DETAILS } from '@/lib/invitationTrial/details';
import { standInEvent } from '@/lib/invitationTrial/standInEvent';
import type { TrialExtra } from '@/lib/invitationTrial/types';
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
              "settings": "Done | 18:00Ceremony | Change | Add photo | Size (px) | Color | Size (px) | Color | Line width (px) | Color",
              "tools": "Delete | Hide section | Drag to move",
            },
            "Wishbook": {
              "settings": null,
              "tools": "Write a wish | Delete | Hide section | Drag to move",
            },
          }
        `);

        // No Social Feed theme and no "No theme". The invitation's opening is theirs to pick.
        await tapBar(en.FeedEditor.themes);
        expect(sheetControls()).toMatchInlineSnapshot(`
          [
            "Done",
            "WEDDING design",
            "WEDDING design",
            "Envelope",
            "Doors",
            "Bow",
            "Glass",
            "No opening",
            "Preview",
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
        await tap(screen.getByRole('button', { name: eventLock.change }));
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
        await tap(screen.getByRole('button', { name: eventLock.change }));
        expect(screen.getByDisplayValue('Saint Nicholas')).toBeInTheDocument();
    });
});

describe('the extras with a price', () => {
    const product = en.PlanNames.products;
    const extra = (name: string) => screen.getByRole('checkbox', { name: (label) => label.startsWith(`${name}, `) });
    const qr = () => extra(product.QR);
    const wishbook = () => extra(product.WISHBOOK);
    const socialFeed = () => extra(product.FEED);
    const tile = (name: string) => screen.queryByRole('button', { name });
    const openAdd = () => tapBar(sections.add);
    const picked: TrialExtra[][] = [];

    // The trial keeps what is picked, as the visitor's page does.
    function Trial({ shown, base }: { shown: string[]; base: FeedEditSource }) {
        const [extras, setExtras] = useState<TrialExtra[]>([]);
        const [layout] = useState(() => ({
            ...base.layout,
            document: {
                ...document,
                sections: document.sections.filter((section) => section.type !== 'feedModule' || shown.includes(String(moduleOfBlock(section)))),
            },
        }));
        const source = useMemo<FeedEditSource>(
            () => ({
                ...base,
                layout,
                priced: {
                    kind: 'trial',
                    plans: COMBINATION_PLANS,
                    extras,
                    setExtras: (next) => {
                        picked.push(next);
                        setExtras(next);
                    },
                },
            }),
            [base, extras, layout],
        );
        return (
            <FeedEditTop
                event={event}
                scope="visitor"
                source={source}
                guest={{ cover: null, rsvp: null }}
                onDone={vi.fn()}
                cover={null}
                rsvp={null}
            />
        );
    }

    const open = async (...shown: string[]) => {
        stubServer(PUBLIC_ANSWERS);
        picked.length = 0;
        markEditorTourSeen(browserStorage(), FEED_TOUR_SEEN_KEY);
        render(
            <TestApp app={{ event: null, member: null, user: null }}>
                <Trial shown={shown} base={visitorSource()} />
            </TestApp>,
        );
        await settle();
        await openAdd();
    };

    const total = () => within(screen.getByRole('dialog')).getByRole('status');

    it('come after the tiles, under their own heading, and are never tiles too', async () => {
        await open();
        expect(screen.getByRole('heading', { name: en.PricedExtras.heading })).toBeInTheDocument();
        expect(screen.queryByRole('heading', { name: en.FeedEditor.premium })).toBeNull();
        expect(screen.getAllByRole('checkbox').map((row) => row.getAttribute('aria-label'))).toEqual([
            `${product.QR}, 59€`,
            `${product.WISHBOOK}, 49€`,
            `${product.FEED}, From 89€`,
        ]);
        expect(total()).toBeEmptyDOMElement();
        expect(tile(en.Modules.wishlist.name)).not.toBeNull();
        expect(tile(en.Modules.wishbook.name)).toBeNull();
        expect(within(screen.getByRole('dialog')).queryAllByRole('button', { name: en.Modules.gallery.name })).toHaveLength(1);
    }, 30_000);

    it('picks QR photos in place, and stays picked when the sheet opens again', async () => {
        await open();
        await tap(qr());
        expect(qr()).toBeChecked();
        expect(total()).toHaveTextContent(`${en.PricedExtras.discount}−15€${en.PricedExtras.total}119€`);
        await closeSheet();
        await openAdd();
        expect(qr()).toBeChecked();
        await tap(qr());
        expect(qr()).not.toBeChecked();
        expect(picked).toEqual([['qr'], []]);
    }, 30_000);

    it("takes guests' photos off the page with QR photos, and undo brings both back", async () => {
        await open('gallery');
        expect(qr()).toBeChecked();
        await tap(qr());
        expect(qr()).not.toBeChecked();
        expect(blockNames()).not.toContain(en.Modules.gallery.name);
        await closeSheet();
        await tapBar(undo);
        expect(blockNames()).toContain(en.Modules.gallery.name);
        await openAdd();
        expect(qr()).toBeChecked();
        await closeSheet();
        await tapBar(redo);
        await openAdd();
        expect(qr()).not.toBeChecked();
    }, 30_000);

    it('adds the guest book as a section, and takes it out again', async () => {
        await open();
        await tap(wishbook());
        expect(screen.queryByRole('dialog')).toBeNull();
        expect(blockNames()).toContain(en.Modules.wishbook.name);
        await openAdd();
        expect(wishbook()).toBeChecked();
        await tap(wishbook());
        expect(wishbook()).not.toBeChecked();
        expect(blockNames()).not.toContain(en.Modules.wishbook.name);
        await closeSheet();
        await tapBar(undo);
        await openAdd();
        expect(wishbook()).toBeChecked();
        expect(picked).toEqual([]);
    }, 30_000);

    it('shows a hidden guest book again instead of a second one', async () => {
        await open('wishbook');
        await closeSheet();
        const book = () => blocks().find((item) => item.getAttribute('aria-label') === en.Modules.wishbook.name)!;
        await tap(book());
        await tap(within(book()).getByRole('button', { name: en.InvitationEditor.sections.hide }));
        await openAdd();
        expect(wishbook()).not.toBeChecked();
        await tap(wishbook());
        expect(screen.queryByRole('dialog')).toBeNull();
        expect(blockNames().filter((name) => name === en.Modules.wishbook.name)).toHaveLength(1);
        await openAdd();
        expect(wishbook()).toBeChecked();
    }, 30_000);

    it('includes QR photos in Social Feed, and leaves the guest book to be added', async () => {
        await open();
        await tap(socialFeed());
        expect(socialFeed()).toBeChecked();
        expect(qr()).toHaveAccessibleName(`${product.QR}, ${en.PricedExtras.included}`);
        expect(qr()).toBeChecked();
        await tap(qr());
        expect(picked).toEqual([['socialFeed']]);
        expect(wishbook()).toHaveAccessibleName(`${product.WISHBOOK}, ${en.PricedExtras.included}`);
        expect(wishbook()).not.toBeChecked();
    }, 30_000);
});

// jsdom lays nothing out: the heights are given, and the room is read where the page's CSS takes it from.
describe("the top buttons on the first section's background", () => {
    const NOTE = 'Kept for 7 days';
    const heights = { note: 60, row: 40 };
    const observers = new Set<() => void>();
    const box = () => window.document.querySelector<HTMLElement>('[style*="--feed-edit-top"]')!;
    const room = () => box().style.getPropertyValue('--feed-edit-top');

    const open = async () => {
        stubServer(PUBLIC_ANSWERS);
        Object.assign(heights, { note: 60, row: 40 });
        observers.clear();
        vi.stubGlobal(
            'ResizeObserver',
            class {
                constructor(private readonly changed: () => void) {}
                observe() {
                    observers.add(this.changed);
                }
                unobserve() {}
                disconnect() {
                    observers.delete(this.changed);
                }
            },
        );
        vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockImplementation(function (this: HTMLElement) {
            if (this === editRow()) return heights.row;
            return this.textContent === NOTE ? heights.note : 0;
        });
        await renderFeedEditTop({
            event,
            scope: 'visitor',
            source: visitorSource(),
            app: { event: null, member: null, user: null },
            above: <p>{NOTE}</p>,
        });
    };
    afterEach(() => vi.restoreAllMocks());

    it('reaches up behind the note and the row, and its content stays under them', async () => {
        await open();
        expect(room()).toBe('100px');
        expect(box()).toHaveClass('-mt-(--feed-edit-top)');
        const [cover] = blocks();
        expect(box()).toContainElement(cover);
        const padded = cover.querySelector('.pt-\\(--feed-edit-top\\)');
        expect(padded?.closest('.feed-block')).toBeInTheDocument();
        expect(screen.getByText(NOTE).compareDocumentPosition(editRow()) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
        expect(box()).not.toContainElement(screen.getByText(NOTE));
    });

    it('follows a row that grows, with a save error under it', async () => {
        await open();
        heights.row = 90;
        act(() => observers.forEach((changed) => changed()));
        expect(room()).toBe('150px');
    });
});

import { cleanup, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { storyAppConfig, storyEvent, storyHostMember, storyModules, storyPhotos } from '@/.storybook/fixtures';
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
    settle,
    sheetControls,
    stubServer,
    tap,
    tapBar,
} from '@/components/feed/edit/feedEditTopTestKit';
import { COMBINATION_PLANS } from '@/lib/__fixtures__/eventPlans';
import type { FeedEditSource } from '@/lib/feedEditSource';
import { SAMPLE_SECTIONS } from '@/lib/invitation/samples';
import type { InvitationSection } from '@/lib/invitation/sections';
import { routes } from '@/lib/routes';
import { readThemeFeed } from '@/lib/themeFeed';
import { themeFeedStart } from '@/lib/themeFeedSections';
import en from '@/messages/en.json';

// What edit mode gives hosts and admins today: its tools, sheets, tiles and requests. A third kind of person is added beside
// them (a visitor), and nothing here may change for these two.

vi.mock('next/navigation', () => ({
    useRouter: () => ({ push: vi.fn(), replace: vi.fn(), prefetch: vi.fn() }),
    usePathname: () => '/',
    useSearchParams: () => new URLSearchParams(),
    useParams: () => ({}),
}));
vi.mock('@/components/saveMyDate/invitation/invitationFonts', () => ({ INVITATION_FONT_CLASSES: '' }));

const { sections, preview, tour } = en.InvitationEditor;

const THEMES = ['WEDDING', 'BAPTISM'].map((eventType) => ({
    slug: `theme-${eventType}`,
    name: `${eventType} design`,
    eventType,
    cardColor: null,
    cardThumbUrl: null,
}));
const WALL_THEMES = [{ id: 'wall-1', key: 'sunset', name: 'Sunset wall', theme: null }];
const CATALOGUE = {
    '/theme-presets': WALL_THEMES,
    '/api/invitation-themes': THEMES,
    '/api/invitation-fonts/files': [],
    '/api/invitation-texts': [],
    '/api/text-style-presets': [],
};

afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
    localStorage.clear();
});

const tapRow = (name: string) => tap(within(editRow()).getByRole('button', { name }));

async function report() {
    const settings: Record<string, unknown> = {};
    for (const block of blocks()) settings[block.getAttribute('aria-label') ?? ''] = await blockReport(block);
    return settings;
}

describe('edit mode for a host', () => {
    const event = storyEvent({
        modules: storyModules(['posts', 'stories', 'save_my_date', 'rsvp', 'schedule', 'wishbook', 'theme']),
        coverMedia: storyPhotos[0],
        schedule: { ...storyEvent().schedule, startAt: '2099-07-04T15:00:00Z', endAt: '2099-07-05T02:00:00Z' },
    });
    // On a Save my date design, with a block of each kind that depends on the event: its date, place, schedule and gifts.
    const dto = storyTheme();
    const themed = readThemeFeed(dto, themeFeedStart('WEDDING')).layout;
    const kept = ['feedCover', 'invitation', 'date', 'locations', 'dressCode', 'gift', 'feedRsvp'];
    const program = { ...SAMPLE_SECTIONS.program, id: 'program' } as InvitationSection;
    const document = { ...themed.document, sections: [...themed.document.sections.filter(({ type }) => kept.includes(type)), program] };
    const layout = { themeSlug: dto.slug, revision: 1, document, design: dto.design, imageUrls: {}, updatedAt: '2026-06-01T10:00:00Z' };

    it('offers the same tools, sheets, tiles and requests', async () => {
        const server = stubServer(CATALOGUE);
        await renderFeedEditTop({
            event,
            layout,
            app: { event, member: storyHostMember },
            onSocialFeed: vi.fn(),
            rowAction: <button type="button">Extra</button>,
        });
        expect(rowButtons()).toMatchInlineSnapshot(`
          [
            "Save",
            "Cancel",
            "Editor tour",
            "Preview",
            "Invitation",
            "Social Feed",
            "Extra",
          ]
        `);
        expect(barButtons()).toMatchInlineSnapshot(`
          [
            "Section settings",
            "Themes",
            "Add section",
            "Undo",
            "Redo",
          ]
        `);
        expect(blockNames()).toMatchInlineSnapshot(`
          [
            "Cover",
            "Invitation text",
            "Date",
            "Places",
            "Dress code",
            "Gift - Bank account",
            "RSVP",
            "Wedding schedule",
          ]
        `);
        expect(await report()).toMatchInlineSnapshot(`
          {
            "Cover": {
              "settings": "Done | Cover photo | Couple's names",
              "tools": "",
            },
            "Date": {
              "settings": "Done | Ελληνικά | English | Add photo | Members only | Original | Vertical classic | Horizontal | Vertical numeric | Vertical bullets | Split | Triple | Calendar",
              "tools": "link: Google Calendar | link: Outlook Calendar | link: Yahoo Calendar | Apple Calendar | Delete | Hide section | Drag to move",
            },
            "Dress code": {
              "settings": "Done | #b8dfd3 | Remove color #b8dfd3 | #efe7ec | Remove color #efe7ec | More colors | Add photo | Members only",
              "tools": "Delete | Hide section | Drag to move",
            },
            "Gift - Bank account": {
              "settings": "Done | Add photo | Members only",
              "tools": "Copy | Delete | Hide section | Drag to move",
            },
            "Invitation text": {
              "settings": "Done | Add photo | Members only",
              "tools": "Delete | Hide section | Drag to move",
            },
            "Places": {
              "settings": "Done | Show the welcome place | Add photo | Members only",
              "tools": "Map | Delete | Hide section | Drag to move",
            },
            "RSVP": {
              "settings": null,
              "tools": "Delete | Hide section | Drag to move",
            },
            "Wedding schedule": {
              "settings": "Done | 18:00Ceremony | 18:00Reception | link: Event schedule | Add photo | Members only | Size (px) | Color | Size (px) | Color | Line width (px) | Color",
              "tools": "Delete | Hide section | Drag to move",
            },
          }
        `);
        await tapBar(en.FeedEditor.themes);
        expect(sheetControls()).toMatchInlineSnapshot(`
          [
            "Done",
            "No theme",
            "sunset",
            "WEDDING design",
            "WEDDING design",
            "Envelope",
            "Doors",
            "Bow",
            "Glass",
            "No opening",
          ]
        `);
        await closeSheet();
        await tapBar(sections.add);
        expect(sheetControls()).toMatchInlineSnapshot(`
          [
            "Close",
            "Space",
            "Link button",
            "Couple's names",
            "Preview: Couple's names",
            "The couple",
            "Preview: The couple",
            "Best man & maid of honour",
            "Preview: Best man & maid of honour",
            "Countdown",
            "Preview: Countdown",
            "Gallery",
            "Preview: Gallery",
            "Our Story - The proposal",
            "Preview: Our Story - The proposal",
            "FAQ",
            "Preview: FAQ",
            "Accommodation",
            "Preview: Accommodation",
            "Couple contact",
            "Preview: Couple contact",
            "Contact",
            "Preview: Contact",
            "Photo",
            "Preview: Photo",
            "Blank section",
            "Preview: Blank section",
            "Wishbook",
          ]
        `);
        expect(server.asked()).toMatchInlineSnapshot(`
          [
            "GET /api/events/evt-story/billing",
            "GET /api/events/evt-story/theme-presets",
            "GET /api/events/evt-story/upgrade-options",
            "GET /api/invitation-fonts/files",
            "GET /api/invitation-texts",
            "GET /api/invitation-themes",
            "GET /api/invitation-themes/gamos-001",
            "GET /api/invitation-themes/theme-WEDDING",
            "GET /api/invitation-typography-presets",
            "GET /api/text-style-presets",
          ]
        `);
        // The preview: no bar, and no button of the page's own.
        await closeSheet();
        await tapRow(preview);
        expect(rowButtons()).toMatchInlineSnapshot(`
          [
            "Save",
            "Cancel",
            "Editor tour",
            "Edit",
            "Invitation",
            "Social Feed",
          ]
        `);
        expect(screen.queryByRole('navigation', { name: en.FeedEditor.bar })).toBeNull();
    }, 60_000);
});

describe('the extras a host can still buy', () => {
    const [invitation] = COMBINATION_PLANS;
    const event = storyEvent({ modules: storyModules(['save_my_date', 'rsvp', 'schedule']) });
    const upgrade = (planTierCode: string, payableAmountMinor: number) => ({
        planTierCode,
        currency: 'EUR',
        options: [{ coverageOptionId: `${planTierCode}-12`, months: 12, payableAmountMinor }],
    });
    const open = async (member = storyHostMember) => {
        const server = stubServer({
            ...CATALOGUE,
            '/billing': { eventStatus: 'ACTIVE', planTierCode: invitation.code, plan: invitation, orders: [], addons: [] },
            '/upgrade-options': [upgrade('WEDDING_INVITATION_BOOK', 3400), upgrade('WEDDING_ALL_100', 6400)],
        });
        const appConfig = {
            ...storyAppConfig,
            planTiers: COMBINATION_PLANS,
            modules: ['wishbook', 'quiz_polls'].map((moduleKey) => ({ moduleKey, isEnabled: true, sortOrder: 0 })),
            // Sold on this plan as add-ons too.
            paidServices: ['wishbook', 'quiz_polls'].map((grantsModuleKey) => ({
                id: grantsModuleKey,
                code: grantsModuleKey,
                kind: 'MODULE_UNLOCK',
                isAssignable: true,
                isPublic: true,
                grantsModuleKey,
                planTierIds: [invitation.id],
                sortOrder: 0,
            })),
        } as unknown as typeof storyAppConfig;
        await renderFeedEditTop({ event, app: { event, member, appConfig } });
        await tapBar(sections.add);
        await settle();
        return server;
    };
    const links = () =>
        [...document.querySelectorAll('[role="dialog"] a[href]')].map((link) => [link.getAttribute('aria-label'), link.getAttribute('href')]);

    it('opens the payment for the difference, and sells nothing twice', async () => {
        await open();
        expect(screen.getByRole('heading', { name: en.PricedExtras.heading })).toBeInTheDocument();
        expect(links()).toEqual([
            [en.Modules.quiz_polls.name, routes.events.settingsAddons(event.id, { add: 'quiz_polls' })],
            [
                `${en.PlanNames.products.WISHBOOK}, +34€`,
                routes.events.checkoutReview(event.id, 'upgrade', { code: 'WEDDING_INVITATION_BOOK', option: 'WEDDING_INVITATION_BOOK-12' }),
            ],
            [
                `${en.PlanNames.products.FEED}, +64€`,
                routes.events.checkoutReview(event.id, 'upgrade', { code: 'WEDDING_ALL_100', option: 'WEDDING_ALL_100-12' }),
            ],
        ]);
        expect(screen.queryByRole('checkbox')).toBeNull();
    }, 30_000);

    it('asks no prices for a co-host, who sees the sheet as it was', async () => {
        const server = await open({ ...storyHostMember, id: 'mem-cohost' });
        expect(screen.queryByRole('heading', { name: en.PricedExtras.heading })).toBeNull();
        expect(screen.getByRole('heading', { name: en.FeedEditor.premium })).toBeInTheDocument();
        expect(links().map(([name]) => name)).toEqual([en.Modules.wishbook.name, en.Modules.quiz_polls.name]);
        expect(server.asked().filter((call) => call.endsWith('/upgrade-options'))).toEqual([]);
    }, 30_000);
});

describe("a host's tour of edit mode", () => {
    it('ends on Save', async () => {
        stubServer(CATALOGUE);
        const event = storyEvent({ modules: storyModules(['save_my_date']) });
        await renderFeedEditTop({ event, app: { event, member: storyHostMember } });
        await tapRow(tour.help);
        const titles: string[] = [];
        for (let next = screen.queryByRole('button', { name: tour.next }); next; next = screen.queryByRole('button', { name: tour.next })) {
            titles.push(document.querySelector('[role="dialog"] h2')?.textContent ?? '');
            await tap(next);
        }
        titles.push(document.querySelector('[role="dialog"] h2')?.textContent ?? '');
        expect(titles).toMatchInlineSnapshot(`
          [
            "Welcome",
            "Edit text",
            "Add a section",
            "Section tools",
            "Edit photos",
            "Themes",
            "Preview",
            "Save your changes",
          ]
        `);
    }, 60_000);
});

describe("edit mode for an admin's theme", () => {
    const { event, layout } = readThemeFeed(storyTheme(), themeFeedStart('WEDDING'));
    const source: FeedEditSource = {
        layout,
        save: async () => ({ revision: 4 }),
        isStale: () => false,
        saving: false,
        reload: async () => {},
        uploadImage: vi.fn(),
        sendPhoto: vi.fn(),
    };

    it('offers the same tools, sheets and requests', async () => {
        const server = stubServer(CATALOGUE);
        await renderFeedEditTop({ event, scope: 'theme', source, app: { event, member: null }, rowAction: <button type="button">Extra</button> });
        expect(rowButtons()).toMatchInlineSnapshot(`
          [
            "Save",
            "Cancel",
            "Preview",
            "Extra",
          ]
        `);
        expect(barButtons()).toMatchInlineSnapshot(`
          [
            "Section settings",
            "Add section",
            "Undo",
            "Redo",
          ]
        `);
        expect(blockNames()).toMatchInlineSnapshot(`
          [
            "Cover",
            "Invitation text",
            "Couple's names",
            "The couple",
            "Best man & maid of honour",
            "Date",
            "Countdown",
            "Places",
            "Gallery",
            "Our Story - The proposal",
            "Dress code",
            "FAQ",
            "Accommodation",
            "Gift - Bank account",
            "Couple contact",
            "Contact",
            "RSVP",
          ]
        `);
        expect(await report()).toMatchInlineSnapshot(`
          {
            "Accommodation": {
              "settings": "Done | Drag to reorder | Ξενοδοχείο | Add place to stay | Add photo | Members only | Border width (px) | Border | Fill | list: Background effect",
              "tools": "Website | Map | Delete | Hide section | Drag to move",
            },
            "Best man & maid of honour": {
              "settings": "Done | Drag to reorder | Κώστας | Add person | Add photo | Members only | list: Background effect",
              "tools": "Upload photo | Delete | Hide section | Drag to move",
            },
            "Contact": {
              "settings": "Done | Add photo | Members only | Font | Icon and title color | list: Background effect",
              "tools": "Phone | Message | Email | Facebook | Instagram | TikTok | Delete | Hide section | Drag to move",
            },
            "Countdown": {
              "settings": "Done | Add photo | Members only | Font | Number size (px) | Color | list: Background effect",
              "tools": "Delete | Hide section | Drag to move",
            },
            "Couple contact": {
              "settings": "Done | Add photo | Members only | Font | Icon and title color | list: Background effect",
              "tools": "Phone | Message | Email | Facebook | Instagram | TikTok | Phone | Message | Email | Facebook | Instagram | TikTok | Delete | Hide section | Drag to move",
            },
            "Couple's names": {
              "settings": "Done | Add photo | Members only | list: Background effect",
              "tools": "Delete | Hide section | Drag to move",
            },
            "Cover": {
              "settings": "Done",
              "tools": "",
            },
            "Date": {
              "settings": "Done | Ελληνικά | English | Add photo | Members only | Original | Vertical classic | Horizontal | Vertical numeric | Vertical bullets | Split | Triple | Calendar | list: Background effect",
              "tools": "link: Google Calendar | link: Outlook Calendar | link: Yahoo Calendar | Apple Calendar | Delete | Hide section | Drag to move",
            },
            "Dress code": {
              "settings": "Done | #b8dfd3 | Remove color #b8dfd3 | #efe7ec | Remove color #efe7ec | More colors | Add photo | Members only | list: Background effect",
              "tools": "Delete | Hide section | Drag to move",
            },
            "FAQ": {
              "settings": "Done | Drag to reorder | Υπάρχει πάρκινγκ; | Add question | Add photo | Members only | Font | Size (px) | Color | Font | Size (px) | Color | Fill | Border | Border width (px) | list: Background effect",
              "tools": "Delete | Hide section | Drag to move",
            },
            "Gallery": {
              "settings": "Done | Add photos |  | Members only | Grid | Mosaic | Slideshow | One large | Circle | Square | Rectangle | Rounded | list: Background effect",
              "tools": "Add photos | Delete | Hide section | Drag to move",
            },
            "Gift - Bank account": {
              "settings": "Done | Add photo | Members only | list: Background effect",
              "tools": "Copy | Delete | Hide section | Drag to move",
            },
            "Invitation text": {
              "settings": "Done | Add photo | Members only | list: Background effect",
              "tools": "Delete | Hide section | Drag to move",
            },
            "Our Story - The proposal": {
              "settings": "Done | Add photo | Members only | list: Background effect",
              "tools": "Delete | Hide section | Drag to move",
            },
            "Places": {
              "settings": "Done | Show the welcome place | Add photo | Members only | list: Background effect",
              "tools": "Map | Delete | Hide section | Drag to move",
            },
            "RSVP": {
              "settings": null,
              "tools": "Submit | Delete | Hide section | Drag to move",
            },
            "The couple": {
              "settings": "Done | Add photo | Members only | list: Background effect",
              "tools": "Upload photo | Upload photo | Delete | Hide section | Drag to move",
            },
          }
        `);
        await tapBar(sections.add);
        expect(sheetControls()).toMatchInlineSnapshot(`
          [
            "Close",
            "Photo",
            "Preview: Photo",
            "Blank section",
            "Preview: Blank section",
          ]
        `);
        expect(server.asked()).toMatchInlineSnapshot(`
          [
            "GET /api/invitation-fonts/files",
            "GET /api/invitation-texts",
            "GET /api/invitation-themes/gamos-001",
            "GET /api/text-style-presets",
          ]
        `);
        // The preview: no bar, and no button of the page's own.
        await closeSheet();
        await tapRow(preview);
        expect(rowButtons()).toMatchInlineSnapshot(`
          [
            "Save",
            "Cancel",
            "Edit",
          ]
        `);
        expect(screen.queryByRole('navigation', { name: en.FeedEditor.bar })).toBeNull();
    }, 60_000);
});

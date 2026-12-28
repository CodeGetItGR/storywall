import * as Sentry from '@sentry/nextjs';
import { cleanup, screen, within } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

import { storyModules } from '@/.storybook/fixtures';
import {
    CIRCUS_EVENT_ID,
    circusEvent,
    circusHandlers,
    circusLayout,
    circusSections,
    saved,
    savedModule,
} from '@/components/designs/feed/designedFeedData';
import { designServer, drawDesigned, drawnSections, sectionOf, stubBrowser } from '@/components/designs/feed/testDesignedFeed';
import { keptDesign } from '@/components/designs/proof/keptDesign';
import { curtainSeen } from '@/lib/designs/curtainSeen';
import type { InvitationSection } from '@/lib/invitation/sections';

// The whole of an invitation with a design made of files, drawn for each viewer with the real hooks.

vi.hoisted(() => {
    process.env.NEXT_PUBLIC_API_BASE_URL = 'http://api.test';
});
vi.mock('@/components/designs/playpenFont', () => ({ playpenSans: { variable: 'playpen', className: 'playpen' } }));
vi.mock('@/components/saveMyDate/invitation/invitationFonts', () => ({ INVITATION_FONT_CLASSES: 'fonts' }));
vi.mock('next/navigation', () => ({
    usePathname: () => '/events/evt-circus/feed',
    useSearchParams: () => new URLSearchParams(),
    useRouter: () => ({ push() {}, replace() {}, refresh() {}, prefetch() {} }),
}));
// The server's build of it lets every error through.
vi.mock('@sentry/nextjs', async () => ({ ErrorBoundary: (await import('@sentry/react')).ErrorBoundary, captureException: vi.fn() }));

// The game breaks while it is drawn.
const game = vi.hoisted(() => ({ isBroken: false }));
vi.mock('@/components/designs/feed/DesignGame', async (original) => {
    const real = await original<typeof import('@/components/designs/feed/DesignGame')>();
    return {
        DesignGame: (props: Parameters<typeof real.DesignGame>[0]) => {
            if (game.isBroken) throw new Error('broken');
            return <real.DesignGame {...props} />;
        },
    };
});

vi.setConfig({ testTimeout: 30_000 });
beforeAll(() => designServer.listen({ onUnhandledRequest: 'bypass' }));
afterAll(() => designServer.close());
beforeEach(() => {
    stubBrowser();
    vi.mocked(Sentry.captureException).mockClear();
});
afterEach(() => {
    cleanup();
    designServer.resetHandlers();
    vi.unstubAllGlobals();
});

const ALL = ['cover', 'invitation', 'countdown', 'parents', 'godparents', 'schedule', 'places', 'game', 'photos', 'wishes', 'gift', 'rsvp'];
const layoutWith = (...sections: InvitationSection[]) => circusLayout(sections);

describe('who draws each saved section', () => {
    it.each(['guest', 'host'] as const)('gives the design every one it has a look for (%s)', async (as) => {
        drawDesigned({ as });
        await screen.findByText(/Γιαγιά Μαρία/);
        expect(drawnSections()).toEqual(ALL);
        // None of them is in the app's own look too.
        expect(document.querySelectorAll('.dz_between')).toHaveLength(0);
        expect(screen.queryByText("The app's own cover")).toBeNull();
        expect(within(sectionOf('rsvp')!).getByText('The reply')).toBeInTheDocument();
    });

    it('draws a signed-out guest all but the wishes, which are for members', () => {
        drawDesigned({ as: 'signedOut' });
        expect(drawnSections()).toEqual(ALL.filter((name) => name !== 'wishes' && name !== 'gift'));
    });

    it("keeps the app's own drawing for what the design has no look for, in its place", () => {
        drawDesigned({
            layout: layoutWith(
                saved('invitation', { text: 'Ελάτε!' }),
                saved('faq', { items: [{ id: 'q', question: 'Πάρκινγκ;', answer: 'Ναι.' }] }),
                saved('locations'),
            ),
        });
        const [, invitation, faq, places] = [...document.querySelectorAll('.dz_root > *')];
        expect(invitation).toHaveAttribute('data-dz-section', 'invitation');
        expect(faq).toHaveClass('dz_between');
        expect(within(faq as HTMLElement).getByText('Πάρκινγκ;')).toBeInTheDocument();
        expect(places).toHaveAttribute('data-dz-section', 'places');
    });
});

describe('what the sections say', () => {
    const headingOf = (name: string) => within(sectionOf(name)!).queryByRole('heading', { level: 2 })?.textContent;

    it("have the design's headings in the reader's language while the host has written none", () => {
        const headings = (lang: 'el' | 'en') => {
            drawDesigned({ lang });
            const found = ['parents', 'godparents', 'places', 'photos', 'rsvp'].map(headingOf);
            cleanup();
            return found;
        };
        const words = (lang: 'el' | 'en') =>
            ['parents', 'godparents', 'places', 'photos', 'rsvp'].map((name) => (keptDesign.pack!.texts as never)[name]['heading'][lang]);
        expect(headings('el')).toEqual(words('el'));
        expect(headings('en')).toEqual(words('en'));
    });

    it.each(['el', 'en'] as const)("keep the host's own heading in both languages, and none where they took it out (%s)", (lang) => {
        const sections = circusSections().map((section) => {
            if (section.type === 'locations') return { ...section, texts: { heading: 'Πώς θα έρθετε' } };
            if (section.type === 'parentsPhoto') return { ...section, data: { ...section.data, parentsTitle: '' } };
            return section;
        }) as InvitationSection[];
        drawDesigned({ lang, layout: circusLayout(sections) });
        expect(headingOf('places')).toBe('Πώς θα έρθετε');
        expect(headingOf('parents')).toBeUndefined();
    });
});

describe('sections with nothing in them', () => {
    const event = circusEvent({ sessions: [], modules: storyModules(['posts', 'save_my_date', 'rsvp', 'schedule', 'wishbook', 'wishlist']) });
    const layout = layoutWith(saved('parentsPhoto'), savedModule('schedule'), saved('locations'), saved('gallery'), savedModule('wishlist'));

    it('leave the page for a guest', async () => {
        designServer.use(...circusHandlers({ wishes: [], gift: null }));
        drawDesigned({ event, layout });
        // The gift account is on its way: its block is there and design.css hides it.
        const waiting = [...document.querySelectorAll('.dz_between')];
        expect(waiting.map((block) => block.matches('.dz_between:has(.feed-block-hides-empty > div > .feed-native:empty)'))).toEqual([true]);
        await vi.waitFor(() => expect(document.querySelectorAll('.dz_between')).toHaveLength(0));
        expect(drawnSections()).toEqual(['cover', 'places', 'rsvp']);
    });

    it("show a host the app's cards that fill them", async () => {
        designServer.use(...circusHandlers({ wishes: [], gift: null }));
        drawDesigned({ as: 'host', event, layout });
        await vi.waitFor(() => expect(document.querySelectorAll('.dz_between').length).toBeGreaterThan(0));
        expect(drawnSections()).not.toContain('gift');
    });

    it('leave the reply out where there is none to give, and the way to it', () => {
        drawDesigned({ rsvp: null });
        expect(drawnSections()).not.toContain('rsvp');
        expect(sectionOf('cover')!.querySelector('a[href^="#"], button.dz_link')).toBeNull();
    });
});

describe('around the sections', () => {
    it('draws the row over the cover, the locks where they belong and the closing line', () => {
        drawDesigned({
            coverRow: <p>switch</p>,
            locked: (after) => (after === 'invitation' ? <p>locked</p> : null),
            endLine: <p>made with</p>,
        });
        expect(screen.getByText('switch').parentElement).toHaveClass('dz_row');
        const lock = screen.getByText('locked').closest('.dz_between')!;
        expect(lock.previousElementSibling).toBe(sectionOf('invitation'));
        expect(lock.nextElementSibling).toBe(sectionOf('countdown'));
        expect(screen.getByText('made with').closest('.dz_end')).not.toBeNull();
    });

    it("puts what a host added to a section inside it, in the design's place for it", () => {
        const text = { id: 'note', kind: 'text', role: 'paragraph', text: 'Φέρτε μαγιό', style: {} };
        const layout = layoutWith(saved('locations', {}, { elements: [text] as never }));
        drawDesigned({ layout });
        expect(within(sectionOf('places')!).getByText('Φέρτε μαγιό')).toBeInTheDocument();
    });
});

describe('a design this app can not draw', () => {
    it("gives the page in the app's own look and reports it, when the file can't be read", () => {
        drawDesigned({ layout: circusLayout(undefined, { ...keptDesign.pack, format: 99 }) });
        expect(drawnSections()).toEqual([]);
        expect(screen.getByText("The app's own cover")).toBeInTheDocument();
        expect(screen.getByText('The reply')).toBeInTheDocument();
        expect(Sentry.captureException).toHaveBeenCalledOnce();
        expect(String(vi.mocked(Sentry.captureException).mock.calls[0][0])).toContain('to-tsirko');
        expect(curtainSeen(CIRCUS_EVENT_ID)).toBe(true);
    });

    it('does the same when a section breaks while it is drawn', () => {
        vi.spyOn(console, 'error').mockImplementation(() => {});
        game.isBroken = true;
        drawDesigned();
        game.isBroken = false;
        expect(screen.getByText("The app's own cover")).toBeInTheDocument();
        expect(drawnSections()).toEqual([]);
        vi.restoreAllMocks();
    });

    it('draws the next design a host picks after one that broke', () => {
        vi.spyOn(console, 'error').mockImplementation(() => {});
        game.isBroken = true;
        const { redraw } = drawDesigned();
        game.isBroken = false;
        expect(drawnSections()).toEqual([]);
        redraw({ layout: { ...circusLayout(), themeSlug: 'another-one' } });
        expect(drawnSections()).toContain('game');
        vi.restoreAllMocks();
    });
});

it('lets a guest write a wish while the server gives none', async () => {
    designServer.use(http.get('*/api/events/:eventId/wishbook/mine', () => new HttpResponse(null, { status: 500 })));
    drawDesigned({ layout: layoutWith(savedModule('wishbook')) });
    // The form is still there: a guest can write one.
    expect(await screen.findByRole('textbox')).toBeInTheDocument();
});

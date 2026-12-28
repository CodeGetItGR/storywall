import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook, waitFor } from '@testing-library/react';
import { produce } from 'immer';
import type { ReactNode } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { type FeedTopEditing, useFeedTop } from '@/hooks/useFeedTop';
import type { EventDetailResponseDto, FeedLayoutDto } from '@/lib/api/types';
import { defaultFeedLayout, feedLayoutKeys, wallThemeDesign } from '@/lib/feedLayout';
import { feedModuleSection } from '@/lib/feedModuleBlocks';
import { createFeedModeSection } from '@/lib/feedSections';
import { EVERY_SECTION_SINCE } from '@/lib/feedStarterSections';
import { createSection } from '@/lib/invitation/newSection';
import { SAMPLE_SECTIONS, SAMPLE_THEME } from '@/lib/invitation/samples';
import type { InvitationSection } from '@/lib/invitation/sections';
import type { TypographyPresetOption } from '@/lib/invitation/themeEditing';
import { invitationTypographyPresetKeys } from '@/lib/invitation/themeEditing';
import { FeedEditorFlagProvider } from '@/providers/FeedEditorFlagProvider';

vi.mock('next-intl', () => ({ useLocale: () => 'en' }));
const viewer = vi.hoisted(() => ({ isHost: false, signedIn: true }));
vi.mock('@/hooks/useAuth', () => ({ useAuth: () => ({ isAuthenticated: viewer.signedIn }) }));
// What the server has answered so far, and the ids it was asked with.
const server = vi.hoisted(() => ({ role: undefined as object | null | undefined, asked: [] as (string | null)[] }));
vi.mock('@/hooks/useVendors', () => ({
    useMyVendorRole: (id: string | null) => {
        server.asked.push(id);
        return { data: id ? server.role : undefined };
    },
}));
// undefined: still on its way.
const gift = vi.hoisted(() => ({ account: null as object | null | undefined }));
vi.mock('@/hooks/useGiftAccount', () => ({
    useGiftAccount: (id: string | null) => ({ data: id ? gift.account : undefined, isLoading: id !== null && gift.account === undefined }),
}));
vi.mock('@/providers/EventProvider', () => ({ useIsHost: () => viewer.isHost }));
vi.mock('@/hooks/useAdminInvitationThemes', () => ({ useInvitationFonts: () => ({ data: [] }) }));

// An event that has ended: the read-only feed keeps its sections but RSVP (KAN-323).
const event = {
    id: 'e-1',
    theme: null,
    description: null,
    location: { name: null, address: null, mapsUrl: null },
    schedule: { endAt: '2020-01-01T00:00:00Z' },
} as unknown as EventDetailResponseDto;

const SMD = ['save_my_date', 'rsvp'].map((moduleKey) => ({ moduleKey, isAvailable: true }));
const smdEvent = { ...event, modules: SMD } as unknown as EventDetailResponseDto;

// saved: the feed layout in the cache (null: nothing saved). pairings: the WEDDING font pairings in the cache.
function wrapperWith(saved: FeedLayoutDto | null, pairings?: TypographyPresetOption[]) {
    return function Wrapper({ children }: { children: ReactNode }) {
        const client = new QueryClient({ defaultOptions: { queries: { retry: false, staleTime: Infinity } } });
        client.setQueryData(feedLayoutKeys.detail('e-1'), saved);
        if (pairings) client.setQueryData(invitationTypographyPresetKeys.list('WEDDING'), pairings);
        return (
            <QueryClientProvider client={client}>
                <FeedEditorFlagProvider enabled>{children}</FeedEditorFlagProvider>
            </QueryClientProvider>
        );
    };
}

const wrapper = wrapperWith(null);

// The starter prompt reads next-intl, which these tests do not provide.
vi.mock('@/hooks/useFeedStarterPrompt', () => ({ useFeedStarterPrompt: () => undefined }));

// New sections' headings and hints read next-intl, which these tests do not provide: the real Greek messages stand in (KAN-294).
vi.mock('@/hooks/useSectionCopy', async () => {
    const { sectionCopy } = await import('@/lib/invitation/__fixtures__/sectionStart');
    const copy = sectionCopy('el');
    return { useSectionCopy: () => copy };
});
vi.mock('@/hooks/useSectionHinter', async () => {
    const { sectionHinter } = await import('@/lib/invitation/__fixtures__/sectionStart');
    const hinter = sectionHinter('el', 'WEDDING');
    return { useSectionHinter: () => hinter };
});

vi.stubGlobal('matchMedia', (query: string) => ({ matches: false, media: query, addEventListener() {}, removeEventListener() {} }));

describe('useFeedTop before the saved layout is here', () => {
    const layoutOf = (shown: EventDetailResponseDto) => {
        const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
        const around = ({ children }: { children: ReactNode }) => (
            <QueryClientProvider client={client}>
                <FeedEditorFlagProvider enabled>{children}</FeedEditorFlagProvider>
            </QueryClientProvider>
        );
        return renderHook(() => useFeedTop(shown), { wrapper: around }).result;
    };

    it('says so on an event with an invitation, until it is here or reading it has failed', async () => {
        const answer = Promise.withResolvers<Response>();
        vi.stubGlobal('fetch', () => answer.promise);
        const waiting = layoutOf(smdEvent);
        expect(waiting.current.isLoading).toBe(true);
        expect(layoutOf(event).current.isLoading).toBe(false);
        expect(renderHook(() => useFeedTop(smdEvent), { wrapper }).result.current.isLoading).toBe(false);
        answer.reject(new TypeError('Failed to fetch'));
        await waitFor(() => expect(waiting.current.isLoading).toBe(false));
    });
});

describe('useFeedTop while editing', () => {
    const dressCode = { ...(SAMPLE_SECTIONS.dressCode as InvitationSection), id: 'dress' };
    const base = defaultFeedLayout();
    const editing = produce({ ...base, sections: [...base.sections, dressCode] }, (draft) => {
        draft.sections[2].visible = false;
    });
    const theme = { ...wallThemeDesign(null), colors: { ...wallThemeDesign(null).colors, primary: '#123456' } };
    const media = () => 'https://example.test/held.jpg';

    it('draws the edited document with every block, never folded, even after the event', () => {
        const { result } = renderHook(() => useFeedTop(smdEvent, { document: editing, theme, media }), { wrapper });
        expect(result.current.frame.middle.map((section) => section.id)).toEqual(['feed-feedRsvp', 'dress']);
        expect(result.current.frame.rsvp).toBeNull();
        expect(result.current.look).toBe(true);
        expect(result.current.sections).toBe(editing.sections);
    });

    it("leaves Save my date's sections out on an event without the module", () => {
        const prompt = { ...createFeedModeSection('feedPrompt', () => 'p'), visible: false };
        const document = { ...editing, sections: [...editing.sections, feedModuleSection('quiz_polls', () => 'module'), prompt] };
        const { result } = renderHook(() => useFeedTop(event, { document, theme, media }), { wrapper });
        expect(result.current.frame.feed.map((section) => section.id)).toEqual(['p']);
        expect(result.current.sections.map((section) => section.type)).not.toContain('dressCode');
        expect(result.current.look).toBe(false);
    });

    it('draws everything but the feed sections as on the feed without Save my date: nothing else is edited there', () => {
        const open = { ...event, description: 'Hello', schedule: { endAt: null } } as unknown as EventDetailResponseDto;
        const frameOf = (shown: EventDetailResponseDto, document = base) =>
            renderHook(() => useFeedTop(shown, { document, theme, media }), { wrapper }).result.current.frame;
        // The event's description is never drawn (KAN-324).
        expect(frameOf(open)).toMatchObject({ middle: [], rsvp: { type: 'feedRsvp' } });
        // Hidden: not drawn. After the event RSVP leaves (KAN-323).
        expect(frameOf(open, editing)).toMatchObject({ middle: [], rsvp: null });
        expect(frameOf(event)).toMatchObject({ middle: [], rsvp: null });
    });

    it('draws the held theme and its images, and the picked background colour', () => {
        const coloured = produce(editing, (draft) => {
            draft.overrides.backgroundColor = '#F5E6D3';
        });
        const { result } = renderHook(() => useFeedTop(event, { document: coloured, theme, media }), { wrapper });
        expect(result.current.ctx.theme).toBe(theme);
        expect(result.current.ctx.media('m-1')).toBe('https://example.test/held.jpg');
        expect(result.current.pageBackground).toBe('#F5E6D3');
    });

    it("hands the edited cover's graduates to the render context (KAN-306)", () => {
        const maria = { id: 'g1', name: 'Μαρία', degree: 'Πτυχίο Νομικής', university: 'ΑΠΘ' };
        const document = produce(editing, (draft) => {
            const cover = draft.sections.find((section) => section.type === 'feedCover')!;
            if (cover.type === 'feedCover') cover.data.graduates = [maria];
        });
        const { result } = renderHook(() => useFeedTop(smdEvent, { document, theme, media }), { wrapper });
        expect(result.current.ctx.graduates).toEqual([maria]);
    });

    it('draws every block at its saved height, for guests and while editing (KAN-340)', () => {
        expect(renderHook(() => useFeedTop(event), { wrapper }).result.current.ctx.savedHeights).toBe(true);
        expect(renderHook(() => useFeedTop(event, { document: editing, theme, media }), { wrapper }).result.current.ctx.savedHeights).toBe(true);
    });

    it('keeps the read-only rules without it', () => {
        const { result } = renderHook(() => useFeedTop(event), { wrapper });
        expect(result.current.frame.middle).toEqual([]);
        expect(result.current.frame.rsvp).toBeNull();
        expect(result.current.pageBackground).toBeNull();
    });
});

describe('useFeedTop on the feed', () => {
    it("hands back the saved layout's background colour", () => {
        const document = produce(defaultFeedLayout(), (draft) => {
            draft.overrides.backgroundColor = '#F5E6D3';
        });
        const saved: FeedLayoutDto = { themeSlug: null, revision: 3, document, design: null, imageUrls: {}, updatedAt: '2026-11-22T10:00:00Z' };
        const { result } = renderHook(() => useFeedTop(event), { wrapper: wrapperWith(saved) });
        expect(result.current.pageBackground).toBe('#F5E6D3');
    });
});

describe('useFeedTop and the Save my date module', () => {
    const faq = { ...(SAMPLE_SECTIONS.faq as InvitationSection), id: 'faq' };
    const prompt = createFeedModeSection('feedPrompt', () => 'p');
    const base = defaultFeedLayout();
    const document = { ...base, sections: [...base.sections, faq, feedModuleSection('quiz_polls', () => 'module'), prompt] };
    const saved: FeedLayoutDto = { themeSlug: null, revision: 3, document, design: null, imageUrls: {}, updatedAt: '2026-11-22T10:00:00Z' };
    const upcoming = (modules: string[]) =>
        ({
            ...event,
            schedule: { endAt: null },
            modules: modules.map((moduleKey) => ({ moduleKey, isAvailable: true })),
        }) as unknown as EventDetailResponseDto;
    const topOf = (modules: string[]) => renderHook(() => useFeedTop(upcoming(modules)), { wrapper: wrapperWith(saved) }).result.current;

    it('draws its sections and module blocks with it', () => {
        const top = topOf(['save_my_date', 'rsvp', 'quiz_polls']);
        expect(top.frame.middle.map((section) => section.id)).toEqual(['feed-feedRsvp', 'faq', 'module']);
        expect(top.frame.feed.map((section) => section.id)).toEqual(['p']);
        expect(top.look).toBe(true);
    });

    it('keeps drawing them after the event, in the same order, without RSVP (KAN-323)', () => {
        const ended = {
            ...upcoming(['save_my_date', 'quiz_polls']),
            schedule: { endAt: '2020-01-01T00:00:00Z' },
        } as unknown as EventDetailResponseDto;
        const top = renderHook(() => useFeedTop(ended), { wrapper: wrapperWith(saved) }).result.current;
        expect(top.frame.middle.map((section) => section.id)).toEqual(['faq', 'module']);
        expect(top.frame.rsvp).toBeNull();
        expect(top.frame.feed.map((section) => section.id)).toEqual(['p']);
    });

    it('keeps them for the host after the event too (KAN-323)', () => {
        viewer.isHost = true;
        const ended = {
            ...upcoming(['save_my_date', 'quiz_polls']),
            schedule: { endAt: '2020-01-01T00:00:00Z' },
        } as unknown as EventDetailResponseDto;
        const top = renderHook(() => useFeedTop(ended), { wrapper: wrapperWith(saved) }).result.current;
        viewer.isHost = false;
        expect(top.frame.middle.map((section) => section.id)).toEqual(['faq', 'module']);
    });

    it('draws neither without it, only the feed sections', () => {
        const top = topOf(['quiz_polls']);
        expect(top.frame.middle).toEqual([]);
        expect(top.sections.map((section) => section.id)).not.toContain('faq');
        expect(top.frame.feed.map((section) => section.id)).toEqual(['p']);
        expect(top.look).toBe(false);
    });
});

describe('useFeedTop on a Save my date theme', () => {
    const themed = { ...defaultFeedLayout(), themeId: 'olive' };
    const saved: FeedLayoutDto = {
        themeSlug: 'olive',
        revision: 2,
        document: themed,
        design: SAMPLE_THEME,
        imageUrls: { 'm-content': 'https://media.test/content.jpg' },
        updatedAt: '2026-11-22T10:00:00Z',
    };

    it("hands back the theme's backdrop, its picture included, and tells the renderer the page draws it", () => {
        const { result } = renderHook(() => useFeedTop(event), { wrapper: wrapperWith(saved) });
        expect(result.current.backdrop).toMatchObject({ color: '#efe7ec' });
        expect(result.current.backdrop?.image?.desktop).toBe('https://media.test/content.jpg');
        expect(result.current.ctx.pageBackdrop).toBe(true);
    });

    it('has none on the wall theme', () => {
        const { result } = renderHook(() => useFeedTop(event), { wrapper });
        expect(result.current.backdrop).toBeNull();
        expect(result.current.ctx.pageBackdrop).toBeFalsy();
    });

    it('puts white text on a picture the backend says is dark', () => {
        const pageTone = { mean: 0.03, dark: 0.01, light: 0.08 };
        const { result } = renderHook(() => useFeedTop(event), { wrapper: wrapperWith({ ...saved, pageTone }) });
        expect(result.current.backdrop?.pictureTone).toEqual(pageTone);
        expect(result.current.ctx.textColor).toBe('#FFFFFF');
    });

    it("keeps text readable on each of the theme's backgrounds from the backend's tones", () => {
        const slotTones = {
            top: { mean: 0.8, dark: 0.7, light: 0.9 },
            content: { mean: 0.7, dark: 0.65, light: 0.75 },
            extra: { mean: 0.1, dark: 0.08, light: 0.12 },
        };
        const ready = { ...smdEvent, createdAt: EVERY_SECTION_SINCE };
        const { result } = renderHook(() => useFeedTop(ready), { wrapper: wrapperWith({ ...saved, slotTones }) });
        expect(result.current.ctx.themeLook?.slotTone).toEqual(slotTones);
        // In edit mode, from the theme the host holds.
        const held = {
            document: themed,
            theme: SAMPLE_THEME,
            media: (id: string) => `https://held.test/${id}`,
            slotTones: { ...slotTones, top: slotTones.extra },
        };
        const editing = renderHook(() => useFeedTop(ready, held), { wrapper: wrapperWith(saved) });
        expect(editing.result.current.ctx.themeLook?.slotTone?.top).toEqual(slotTones.extra);
    });

    it("puts white text on a theme's dark colour without a picture", () => {
        const dark = {
            ...SAMPLE_THEME,
            colors: { ...SAMPLE_THEME.colors, secondary: '#1B2A4A' },
            backgrounds: { ...SAMPLE_THEME.backgrounds, content: { mode: 'cover' as const, stableRepeat: false } },
        };
        const { result } = renderHook(() => useFeedTop(event), { wrapper: wrapperWith({ ...saved, design: dark }) });
        expect(result.current.backdrop?.color).toBe('#1B2A4A');
        expect(result.current.ctx.textColor).toBe('#FFFFFF');
    });

    it('follows the theme held in edit mode', () => {
        const held = { ...SAMPLE_THEME, colors: { ...SAMPLE_THEME.colors, secondary: '#D9E4C8' } };
        const { result } = renderHook(() => useFeedTop(event, { document: themed, theme: held, media: (id) => `https://held.test/${id}` }), {
            wrapper,
        });
        expect(result.current.backdrop?.color).toBe('#D9E4C8');
        expect(result.current.backdrop?.image?.desktop).toBe('https://held.test/m-content');
    });
});

describe('useFeedTop on a design made of files (KAN-363)', () => {
    const pack = { colors: { page: '#fdf3df' }, sections: { game: {} } };
    const game: InvitationSection = { ...(SAMPLE_SECTIONS.game as InvitationSection), id: 'game' };
    const document = produce({ ...defaultFeedLayout(), themeId: 'circus' }, (draft) => {
        draft.sections.push(game);
        draft.overrides.backgroundColor = '#112233';
    });
    const layout = (over: object = {}): FeedLayoutDto => ({
        themeSlug: 'circus',
        revision: 2,
        document,
        design: SAMPLE_THEME,
        pack,
        imageUrls: { 'p-1': 'https://media.test/p-1.webp' },
        updatedAt: '2026-12-28T10:00:00Z',
        ...over,
    });
    const top = (shown = smdEvent, saved = layout()) => renderHook(() => useFeedTop(shown), { wrapper: wrapperWith(saved) }).result.current;

    it('carries the design with its event, for a guest on the page itself', () => {
        expect(top().design).toEqual({
            slug: 'circus',
            pack,
            urls: { 'p-1': 'https://media.test/p-1.webp' },
            event: smdEvent,
            asHost: false,
            signedOut: false,
            isPreview: false,
        });
    });

    it("draws the design's own colour behind the page, whatever colour the host had picked before", () => {
        const { backdrop, pageBackground } = top();
        expect(backdrop).toMatchObject({ color: '#fdf3df', image: null });
        expect(pageBackground).toBeNull();
    });

    it('draws the game only when the design has one', () => {
        const middle = (saved: FeedLayoutDto) => top(smdEvent, saved).frame.middle.map((section) => section.id);
        expect(middle(layout())).toContain('game');
        expect(middle(layout({ pack: { ...pack, sections: {} } }))).not.toContain('game');
        expect(middle(layout({ pack: null }))).not.toContain('game');
    });

    it('has none on an event without Save my date', () => {
        expect(top(event).design).toBeNull();
    });

    it('says that edit mode only looks at it', () => {
        const editing = { document, theme: SAMPLE_THEME, media: () => undefined, design: { slug: 'circus', pack, urls: {} } };
        const { result } = renderHook(() => useFeedTop(smdEvent, editing), { wrapper });
        expect(result.current.design).toMatchObject({ slug: 'circus', isPreview: true });
        expect(renderHook(() => useFeedTop(smdEvent, { ...editing, design: null }), { wrapper }).result.current.design).toBeNull();
    });
});

describe("useFeedTop and the host's font pairing (KAN-338)", () => {
    const PLAIN: TypographyPresetOption = { id: 'plain', name: 'Plain', titleFont: 'Georgia', bodyFont: 'Arial', buttonFont: null };
    const wedding = { ...smdEvent, eventType: 'WEDDING' } as unknown as EventDetailResponseDto;
    const paired = { ...defaultFeedLayout(), themeId: 'olive', overrides: { typographyPresetId: 'plain' } };
    const saved = { themeSlug: 'olive', revision: 2, document: paired, design: SAMPLE_THEME, imageUrls: {}, updatedAt: '2026-12-16T10:00:00Z' };

    it("draws a Save my date design in the pairing's fonts, for guests and while editing", () => {
        const feed = renderHook(() => useFeedTop(wedding), { wrapper: wrapperWith(saved, [PLAIN]) });
        expect(feed.result.current.ctx.theme.fonts).toEqual({ title: 'Georgia', body: 'Arial' });
        const edit = renderHook(() => useFeedTop(wedding, { document: paired, theme: SAMPLE_THEME, media: () => undefined }), {
            wrapper: wrapperWith(null, [PLAIN]),
        });
        expect(edit.result.current.ctx.theme.typographyPresetId).toBe('plain');
    });

    it("keeps the design's fonts with a pairing no longer offered, or without Save my date", () => {
        const gone = renderHook(() => useFeedTop(wedding), { wrapper: wrapperWith(saved, []) });
        expect(gone.result.current.ctx.theme.fonts).toEqual(SAMPLE_THEME.fonts);
        const without = renderHook(() => useFeedTop({ ...wedding, modules: [] }), { wrapper: wrapperWith(saved, [PLAIN]) });
        expect(without.result.current.ctx.theme.fonts).toEqual(SAMPLE_THEME.fonts);
    });
});

describe('useFeedTop and a schedule with no sessions', () => {
    afterEach(() => {
        viewer.isHost = false;
    });

    const base = defaultFeedLayout();
    const document = {
        ...base,
        sections: [base.sections[0], feedModuleSection('schedule', () => 'module'), createFeedModeSection('feedSchedule', () => 'today')],
    };
    const saved: FeedLayoutDto = { themeSlug: null, revision: 3, document, design: null, imageUrls: {}, updatedAt: '2026-11-22T10:00:00Z' };
    const church = { id: 'church', title: 'Church', startAt: '2030-06-20T16:00:00Z', endAt: null, deletedAt: null };
    const eventWith = (over: object = {}) =>
        ({
            ...event,
            modules: ['save_my_date', 'schedule'].map((moduleKey) => ({ moduleKey, isAvailable: true })),
            schedule: { startAt: '2030-06-20T16:00:00Z', timezone: 'Europe/Athens', endAt: null },
            sessions: [],
            ...over,
        }) as unknown as EventDetailResponseDto;
    const idsOf = (shown: EventDetailResponseDto, asGuest?: boolean) => {
        const editing = asGuest === undefined ? undefined : { document, theme: wallThemeDesign(null), media: () => undefined, asGuest };
        const { frame } = renderHook(() => useFeedTop(shown, editing), { wrapper: wrapperWith(saved) }).result.current;
        return [...frame.middle, ...frame.feed].map((section) => section.id);
    };

    it('leaves the schedule block out for guests', () => {
        expect(idsOf(eventWith())).toEqual([]);
    });

    it("keeps the schedule block for hosts, on the feed and in edit mode, but not in the guest preview; never Today's schedule (KAN-344)", () => {
        viewer.isHost = true;
        expect(idsOf(eventWith())).toEqual(['module']);
        expect(idsOf(eventWith(), false)).toEqual(['module']);
        expect(idsOf(eventWith(), true)).toEqual([]);
    });

    it('keeps the schedule block for everyone once a session has a time', () => {
        expect(idsOf(eventWith({ sessions: [church] }))).toEqual(['module']);
        expect(idsOf(eventWith({ sessions: [{ ...church, startAt: null }] }))).toEqual([]);
    });

    it('leaves the schedule block out once the last session is over, but keeps it in edit mode (KAN-293)', () => {
        viewer.isHost = true;
        const past = eventWith({ sessions: [{ ...church, startAt: '2021-06-20T16:00:00Z', endAt: '2021-06-20T17:00:00Z' }] });
        expect(idsOf(past)).toEqual([]);
        expect(idsOf(past, false)).toEqual(['module']);
    });

    it("leaves the host's card out after the event", () => {
        viewer.isHost = true;
        expect(idsOf(eventWith({ schedule: { startAt: '2020-01-01T00:00:00Z', timezone: 'Europe/Athens', endAt: '2020-01-02T00:00:00Z' } }))).toEqual(
            [],
        );
    });
});

describe("useFeedTop and the invitation's schedules (KAN-326)", () => {
    afterEach(() => {
        viewer.isHost = false;
    });

    const base = defaultFeedLayout();
    const programIcons = { ...(SAMPLE_SECTIONS.programIcons as InvitationSection), id: 'icons' };
    const document = { ...base, sections: [...base.sections, { ...(SAMPLE_SECTIONS.program as InvitationSection), id: 'plain' }, programIcons] };
    const saved: FeedLayoutDto = { themeSlug: null, revision: 3, document, design: null, imageUrls: {}, updatedAt: '2026-11-22T10:00:00Z' };
    const church = {
        id: 'church',
        title: 'Church',
        description: null,
        startAt: '2030-06-20T16:00:00Z',
        locationName: null,
        locationAddress: null,
        mapsUrl: null,
        displayOrder: 0,
        isMain: true,
        isSecondary: false,
        deletedAt: null,
    };
    const eventWith = (sessions: unknown[] | null) =>
        ({
            ...event,
            title: 'Maria & Nikos',
            modules: ['save_my_date', 'schedule'].map((moduleKey) => ({ moduleKey, isAvailable: true })),
            schedule: { startAt: '2030-06-20T16:00:00Z', timezone: 'Europe/Athens', endAt: null },
            coverMedia: null,
            sessions,
        }) as unknown as EventDetailResponseDto;
    const topOf = (shown: EventDetailResponseDto, asGuest?: boolean) => {
        const editing = asGuest === undefined ? undefined : { document, theme: wallThemeDesign(null), media: () => undefined, asGuest };
        return renderHook(() => useFeedTop(shown, editing), { wrapper: wrapperWith(saved) }).result.current;
    };
    const schedules = (top: ReturnType<typeof topOf>) => top.frame.middle.filter((section) => section.id === 'plain' || section.id === 'icons');

    it('shows guests and the guest preview no schedule while the event has no session, nor a note', () => {
        for (const sessions of [[], null]) {
            const member = topOf(eventWith(sessions));
            expect(schedules(member)).toEqual([]);
            expect(member.ctx.scheduleNote).toBeUndefined();
            viewer.isHost = true;
            const preview = topOf(eventWith(sessions), true);
            expect(schedules(preview)).toEqual([]);
            expect(preview.ctx.scheduleNote).toBeUndefined();
            viewer.isHost = false;
        }
    });

    it('shows the host on the feed its saved rows, with the note, while the event has no session', () => {
        viewer.isHost = true;
        for (const sessions of [[], null]) {
            const top = topOf(eventWith(sessions));
            const shown = schedules(top);
            expect(shown.map((section) => section.id)).toEqual(['plain', 'icons']);
            expect(shown[0].type === 'program' && shown[0].data.items).toEqual(
                SAMPLE_SECTIONS.program.type === 'program' && SAMPLE_SECTIONS.program.data.items,
            );
            expect(top.ctx.scheduleNote).toBeDefined();
        }
    });

    it('gives the note in edit mode too, but not once the event has a session', () => {
        viewer.isHost = true;
        expect(topOf(eventWith([]), false).ctx.scheduleNote).toBeDefined();
        expect(topOf(eventWith([church])).ctx.scheduleNote).toBeUndefined();
        expect(topOf(eventWith([church]), false).ctx.scheduleNote).toBeUndefined();
    });

    it('keeps them in edit mode with the rows they hold', () => {
        viewer.isHost = true;
        const shown = schedules(topOf(eventWith([]), false));
        expect(shown.map((section) => section.id)).toEqual(['plain', 'icons']);
        expect(shown[0].type === 'program' && shown[0].data.items).toEqual(
            SAMPLE_SECTIONS.program.type === 'program' && SAMPLE_SECTIONS.program.data.items,
        );
    });

    it("draws the event's sessions as the rows once it has one, for everyone", () => {
        viewer.isHost = true;
        expect(schedules(topOf(eventWith([church]))).map((section) => section.id)).toEqual(['plain', 'icons']);
        expect(schedules(topOf(eventWith([church]), true)).map((section) => section.id)).toEqual(['plain', 'icons']);
        viewer.isHost = false;
        const shown = schedules(topOf(eventWith([church])));
        expect(shown.map((section) => section.id)).toEqual(['plain', 'icons']);
        for (const section of shown) {
            if (section.type !== 'program' && section.type !== 'programIcons') throw new Error('Expected a schedule');
            expect(section.data.items.map((item) => [item.id, item.time, item.label])).toEqual([['church', '19:00', 'Church']]);
        }
    });
});

describe('useFeedTop and a saved framed photo section', () => {
    const base = defaultFeedLayout();
    const PHOTO = { source: 'media', mediaId: 'mine' };
    const framed = (photo: unknown) => {
        const section = createSection('photoFrame', 'WEDDING', () => 'framed');
        return { ...section, elements: section.elements.map((element) => ({ ...element, frameId: 'fr-oval', photo })) } as InvitationSection;
    };
    const open = { ...smdEvent, schedule: { endAt: null } } as unknown as EventDetailResponseDto;
    const media = (id: string) => `/${id}`;
    const draws = (section: InvitationSection, { theme = SAMPLE_THEME, asGuest = false }) => {
        const document = { ...base, sections: [...base.sections, section] };
        const { result } = renderHook(() => useFeedTop(open, { document, theme, media, asGuest }), { wrapper });
        return result.current.frame.middle.some((item) => item.id === 'framed');
    };

    // KAN-329: the theme's frame is on the cover now; a framed photo section saved before is left out.
    it('leaves out a saved framed photo section, for the host editing and for guests', () => {
        expect(draws(framed(undefined), {})).toBe(false);
        expect(draws(framed(PHOTO), {})).toBe(false);
        expect(draws(framed(PHOTO), { asGuest: true })).toBe(false);
    });
});

describe("useFeedTop on a new event's invitation", () => {
    const NEW = '2026-12-22T10:00:00Z';
    const wedding = (createdAt: string) =>
        ({ ...smdEvent, eventType: 'WEDDING', createdAt, schedule: { endAt: null } }) as unknown as EventDetailResponseDto;
    const section = (type: 'invitation' | 'dressCode' | 'faq' | 'contact') =>
        createSection(
            type,
            'WEDDING',
            () => type,
            () => '',
        );
    const base = defaultFeedLayout();
    const document = { ...base, themeId: 'olive', sections: [...base.sections, section('invitation'), section('contact')] };
    const saved: FeedLayoutDto = {
        themeSlug: 'olive',
        revision: 2,
        document,
        design: SAMPLE_THEME,
        imageUrls: { 'm-content': 'https://media.test/content.jpg', 'm-top': 'https://media.test/top.jpg' },
        updatedAt: '2026-12-22T10:00:00Z',
    };
    const topOf = (createdAt: string, layout: FeedLayoutDto = saved, editing?: Parameters<typeof useFeedTop>[1]) =>
        renderHook(() => useFeedTop(wedding(createdAt), editing), { wrapper: wrapperWith(layout) }).result.current;
    const asHost = <T,>(read: () => T): T => {
        viewer.isHost = true;
        const value = read();
        viewer.isHost = false;
        return value;
    };

    it("draws the theme's own backgrounds, and keeps the page's look for Social Feed", () => {
        const { ctx, pageCtx } = topOf(NEW);
        expect(ctx.pageBackdrop).toBeUndefined();
        expect(ctx.ownBackgrounds).toBeUndefined();
        expect([...ctx.themeLook!.autoSlots.keys()]).toEqual(['feed-feedCover', 'feed-feedRsvp', 'invitation']);
        expect(ctx.labels).toBe(pageCtx.labels);
        expect(pageCtx).toMatchObject({ pageBackdrop: true, ownBackgrounds: true });
        expect(pageCtx.themeLook).toBeUndefined();
    });

    it('leaves an older event as it was, on a theme saved before the finished look too', () => {
        const { ctx, pageCtx, frame } = topOf('2026-12-20T10:00:00Z');
        expect(ctx).toBe(pageCtx);
        expect(ctx).toMatchObject({ pageBackdrop: true, ownBackgrounds: true });
        expect(ctx).not.toHaveProperty('themeLook');
        expect(ctx).not.toHaveProperty('readyText');
        expect(ctx).not.toHaveProperty('hint');
        expect(frame.middle.map(({ id }) => id)).toEqual(['feed-feedRsvp']);
        expect(asHost(() => topOf('2026-12-20T10:00:00Z')).ctx).not.toHaveProperty('hint');
    });

    describe('on an older event whose host picked the theme since the finished look', () => {
        const OLDER = '2026-12-20T10:00:00Z';
        // Written by the host: an older event's guests see no general text in an empty one.
        const pickedDocument = produce(document, (draft) => {
            for (const item of draft.sections) {
                if (item.type === 'feedCover') item.data.titleStyle = {};
                if (item.type === 'invitation') item.data.text = 'Σας περιμένουμε.';
            }
        });
        const picked: FeedLayoutDto = { ...saved, document: pickedDocument };
        const media = () => undefined;

        it("draws the theme's design as a new event does, the same for the host, guests and signed-out visitors", () => {
            const guest = topOf(OLDER, picked);
            const look = topOf(NEW, picked).ctx.themeLook;
            expect(guest.ctx.themeLook).toEqual(look);
            expect(guest.ctx.pageBackdrop).toBeUndefined();
            expect(asHost(() => topOf(OLDER, picked)).ctx.themeLook).toEqual(look);
            // The public read leaves an older event's date out (lib/publicFeed.ts).
            const signedOut = renderHook(() => useFeedTop(wedding(''), undefined, picked), { wrapper: wrapperWith(null) }).result.current;
            expect(signedOut.ctx.themeLook).toEqual(look);
        });

        it('draws it in edit mode as soon as it is picked, and as a guest there', () => {
            const editing = { document: pickedDocument, theme: SAMPLE_THEME, media };
            expect(topOf(OLDER, saved, editing).ctx.themeLook).toBeDefined();
            expect(topOf(OLDER, saved, { ...editing, asGuest: true }).ctx.themeLook).toBeDefined();
            expect(topOf(OLDER, picked, { document, theme: SAMPLE_THEME, media }).ctx.themeLook).toBeUndefined();
        });

        it("reads on each of the theme's backgrounds from the backend's tones: saved, signed out and in edit mode", () => {
            const slotTones = {
                top: { mean: 0.8, dark: 0.7, light: 0.9 },
                content: { mean: 0.7, dark: 0.65, light: 0.75 },
                extra: { mean: 0.1, dark: 0.08, light: 0.12 },
            };
            const toned = { ...picked, slotTones };
            expect(topOf(OLDER, toned).ctx.themeLook).toMatchObject({ slotTone: slotTones, measuring: false });
            const signedOut = renderHook(() => useFeedTop(wedding(''), undefined, toned), { wrapper: wrapperWith(null) }).result.current;
            expect(signedOut.ctx.themeLook).toMatchObject({ slotTone: slotTones, measuring: false });
            const editing = { document: pickedDocument, theme: SAMPLE_THEME, media, slotTones };
            expect(topOf(OLDER, saved, editing).ctx.themeLook).toMatchObject({ slotTone: slotTones, measuring: false });
        });

        it('adds no general text or examples to it', () => {
            const { ctx } = asHost(() => topOf(OLDER, picked));
            expect(ctx).not.toHaveProperty('readyText');
            expect(ctx).not.toHaveProperty('hint');
        });

        it("keeps the host's own page colour, and nothing without Save my date", () => {
            const coloured = { ...pickedDocument, overrides: { backgroundColor: '#F5E6D3' } };
            expect(topOf(OLDER, { ...picked, document: coloured }).ctx.themeLook).toBeUndefined();
            const without = { ...wedding(OLDER), modules: [] } as unknown as EventDetailResponseDto;
            const { ctx } = renderHook(() => useFeedTop(without), { wrapper: wrapperWith(picked) }).result.current;
            expect(ctx.themeLook).toBeUndefined();
        });
    });

    const plainLayout = { ...saved, document: { ...document, themeId: base.themeId }, design: null };

    describe('and its blocks with nothing to show', () => {
        const vendorsBlock = { ...feedModuleSection('gallery', () => 'vendors'), data: { module: 'vendors' } };
        const blocks = {
            ...document,
            sections: [...base.sections, feedModuleSection('gallery', () => 'gallery'), feedModuleSection('quiz_polls', () => 'quiz_polls')],
        };
        const layout = { ...saved, document: blocks };
        const all = ['save_my_date', 'rsvp', 'vendors', 'gallery', 'quiz_polls'];
        const shown = (keys = all) =>
            ({ ...wedding(NEW), modules: keys.map((moduleKey) => ({ moduleKey, isAvailable: true })) }) as unknown as EventDetailResponseDto;
        const read = (from = shown(), held?: FeedTopEditing, given?: FeedLayoutDto) => {
            const { frame, ctx } = renderHook(() => useFeedTop(from, held, given), { wrapper: wrapperWith(layout) }).result.current;
            return { ids: frame.middle.map(({ id }) => id), slots: Object.fromEntries(ctx.themeLook?.autoSlots ?? []) };
        };
        const editing = { document: blocks, theme: SAMPLE_THEME, media: () => undefined };

        afterEach(() => {
            Object.assign(server, { role: undefined, asked: [] });
            Object.assign(viewer, { isHost: false, signedIn: true });
        });

        it('draws an invitation saved with Vendors as if the section had never been there', () => {
            const before = {
                ...layout,
                document: { ...blocks, sections: [...base.sections, vendorsBlock, ...blocks.sections.slice(base.sections.length)] },
            };
            const { frame, ctx } = renderHook(() => useFeedTop(shown()), { wrapper: wrapperWith(before as unknown as FeedLayoutDto) }).result.current;
            const now = read();
            expect(now.ids).toEqual(['feed-feedRsvp', 'gallery', 'quiz_polls']);
            expect(frame.middle.map(({ id }) => id)).toEqual(now.ids);
            expect(Object.fromEntries(ctx.themeLook!.autoSlots)).toEqual(now.slots);
            expect(asHost(() => read())).toEqual(now);
        });

        it('keeps every block in edit mode, and asks the server for nothing', () => {
            expect(asHost(() => read(shown(), editing)).ids).toEqual(['feed-feedRsvp', 'gallery', 'quiz_polls']);
            expect(server.asked.every((id) => id === null)).toBe(true);
        });

        it("leaves RSVP out without its module and for the event's vendors, but keeps its place while the role loads", () => {
            const without = read(shown(all.filter((key) => key !== 'rsvp')));
            expect(without.ids).toEqual(['gallery', 'quiz_polls']);
            expect(without.slots).not.toHaveProperty('feed-feedRsvp');
            expect(read().ids).toContain('feed-feedRsvp');
            server.role = { vendorType: 'PHOTOGRAPHER' };
            expect(read()).toEqual(without);
        });

        it('leaves out what only members read before the viewer is signed in; the signed-out page has a card for each', () => {
            viewer.signedIn = false;
            expect(read().ids).toEqual(['feed-feedRsvp', 'quiz_polls']);
            server.asked = [];
            expect(read(shown(), undefined, layout).ids).toEqual(['feed-feedRsvp', 'gallery', 'quiz_polls']);
            expect(server.asked.every((id) => id === null)).toBe(true);
        });

        describe('the gift account', () => {
            const ACCOUNT = { iban: 'GR1601101250000000012300695', accountHolder: 'Eleni G.', bankName: 'Bank', note: null };
            const withGift = { ...layout, document: { ...blocks, sections: [...blocks.sections, feedModuleSection('wishlist', () => 'gift')] } };
            const top = (held?: FeedTopEditing, given?: FeedLayoutDto) => {
                const event = shown([...all, 'wishlist']);
                const { frame, ctx } = renderHook(() => useFeedTop(event, held, given), { wrapper: wrapperWith(withGift) }).result.current;
                return { shown: frame.middle.some(({ id }) => id === 'gift'), turns: [...(ctx.themeLook?.autoSlots.keys() ?? [])].includes('gift') };
            };
            const asGuest = (typedGift?: FeedTopEditing['typedGift']) => top({ ...editing, document: withGift.document, asGuest: true, typedGift });
            const IN = { shown: true, turns: true };
            const OUT = { shown: false, turns: false };

            afterEach(() => {
                gift.account = null;
            });

            it('is on the page for guests once there is one; the host keeps the way to add it', () => {
                expect(top()).toEqual(OUT);
                expect(asHost(() => top())).toEqual(IN);
                gift.account = ACCOUNT;
                expect(top()).toEqual(IN);
            });

            it('keeps its place while it loads', () => {
                gift.account = undefined;
                expect(top()).toEqual(IN);
            });

            it('previews to the host as guests get it, with what the setup guide has typed so far', () => {
                expect(asHost(() => asGuest())).toEqual(OUT);
                expect(asHost(() => asGuest({ iban: ACCOUNT.iban, accountHolder: '', bankName: '' }))).toEqual(IN);
                gift.account = ACCOUNT;
                expect(asHost(() => asGuest())).toEqual(IN);
                expect(asHost(() => asGuest({ iban: '', accountHolder: '', bankName: '' }))).toEqual(OUT);
            });

            it("stays a card on the signed-out page, which can't read the account", () => {
                viewer.signedIn = false;
                expect(top(undefined, withGift)).toEqual(IN);
            });
        });
    });

    it("keeps the host's own page colour, and an older event's plain page", () => {
        const coloured = { ...document, overrides: { backgroundColor: '#F5E6D3' } };
        expect(topOf(NEW, { ...saved, document: coloured }).ctx.themeLook).toBeUndefined();
        expect(topOf('2026-12-20T10:00:00Z', plainLayout).ctx.themeLook).toBeUndefined();
    });

    describe('without a theme (KAN-346)', () => {
        const DARK = '#6b3f24';
        const dino = { presetKey: 'dino' } as EventDetailResponseDto['theme'];
        const media = () => undefined;
        const edit = (wallTheme: EventDetailResponseDto['theme']) => ({
            document: plainLayout.document,
            theme: wallThemeDesign(null),
            media,
            wallTheme,
        });

        it("draws the event's own look on the Invitation: its colours, titles and place pictures", () => {
            const { ctx, defaultLook, backdrop } = topOf(NEW, plainLayout);
            expect(defaultLook?.id).toBe('wedding');
            expect(ctx).toMatchObject({ textColor: DARK, presetMode: true, ownBackgrounds: undefined, centerText: true, savedHeights: true });
            expect(ctx.titleFont).toMatch(/^Alegreya/);
            expect(ctx.media(ctx.theme.art.ceremonyIcon!.image.mediaId)).toBe('/default-look/place-church.webp');
            expect(backdrop).toBeNull();
        });

        it('puts the first section after the cover on the light colour, and then takes turns', () => {
            const { themeLook } = topOf(NEW, plainLayout).ctx;
            expect(themeLook).toMatchObject({ isDefault: true });
            expect([...themeLook!.autoSlots]).toEqual([
                ['feed-feedRsvp', 'content'],
                ['invitation', 'top'],
            ]);
        });

        it('gives every kind of event a picture for its places, on the Invitation only', () => {
            const event = {
                ...wedding(NEW),
                eventType: 'BIRTHDAY',
                location: { name: 'Κτήμα', address: 'Αθήνα', mapsUrl: null },
            } as EventDetailResponseDto;
            const { ctx, pageCtx } = renderHook(() => useFeedTop(event), { wrapper: wrapperWith(plainLayout) }).result.current;
            expect(ctx.eventDetails?.places[0]?.art).toBe('ceremony');
            expect(ctx.media(ctx.theme.art.ceremonyIcon!.image.mediaId)).toBe('/default-look/place-cake.webp');
            expect(pageCtx.eventDetails?.places[0]?.art).toBeUndefined();
        });

        it('leaves what Social Feed draws as it was', () => {
            const { pageCtx } = topOf(NEW, plainLayout);
            const { pageCtx: before } = topOf(NEW, {
                ...plainLayout,
                document: { ...plainLayout.document, overrides: { backgroundColor: '#ffffff' } },
            });
            expect(pageCtx.theme).toEqual(wallThemeDesign(null));
            expect(pageCtx.themeLook).toBeUndefined();
            expect(pageCtx).toMatchObject({ titleFont: before.titleFont, ownBackgrounds: true });
        });

        it('keeps the photos the host uploaded', () => {
            const photo = { ...plainLayout, imageUrls: { 'm-own': 'https://media.test/own.jpg' } };
            expect(topOf(NEW, photo).ctx.media('m-own')).toBe('https://media.test/own.jpg');
        });

        it('follows the theme the host tries on in edit mode', () => {
            expect(topOf(NEW, plainLayout, edit(dino)).defaultLook).toBeNull();
            expect(topOf(NEW, plainLayout, edit(dino)).ctx.themeLook).toBeUndefined();
            expect(topOf(NEW, plainLayout, edit(null)).ctx.textColor).toBe(DARK);
        });
    });

    it('gives guests the general invitation text, and only the host the examples', () => {
        const guest = topOf(NEW);
        expect(guest.ctx.readyText).toBe('Με χαρά σας προσκαλούμε στον γάμο μας.');
        expect(guest.ctx.hint).toBeUndefined();
        expect(guest.frame.middle.map(({ id }) => id)).toEqual(['feed-feedRsvp', 'invitation']);

        const host = asHost(() => topOf(NEW));
        expect(host.ctx.hint).toBeDefined();
        expect(host.frame.middle.map(({ id }) => id)).toEqual(['feed-feedRsvp', 'invitation', 'contact']);
    });

    it('previews as a guest without the examples; edit mode brings its own', () => {
        const media = () => undefined;
        const preview = asHost(() => topOf(NEW, saved, { document, theme: SAMPLE_THEME, media, asGuest: true }));
        expect(preview.ctx.hint).toBeUndefined();
        expect(preview.frame.middle.map(({ id }) => id)).toEqual(['feed-feedRsvp', 'invitation']);
        const editing = asHost(() => topOf(NEW, saved, { document, theme: SAMPLE_THEME, media }));
        expect(editing.ctx.hint).toBeUndefined();
        expect(editing.ctx.themeLook).toBeDefined();
    });
});

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import type { ReactNode } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { storyEvent, storyMedia, storyModules, storySession } from '@/.storybook/fixtures';
import { useInvitationSetupWizard } from '@/hooks/useInvitationSetupWizard';
import { ApiError } from '@/lib/api/client';
import { endpoints } from '@/lib/api/endpoints';
import type { EventDetailResponseDto, EventPatchDto, EventSessionResponseDto, FeedLayoutDto } from '@/lib/api/types';
import { readFeedLayout } from '@/lib/feedLayout';
import { everySection } from '@/lib/feedStarterSections';
import { sectionCopy } from '@/lib/invitation/__fixtures__/sectionStart';
import type { InvitationDocument } from '@/lib/invitation/document';
import { DRAFT_REVISION_STALE_ERROR_CODE } from '@/lib/invitation/drafts';
import type { SetupExtraId } from '@/lib/invitationSetup/config';
import { openNewItem, setItemField, setSetupText } from '@/lib/invitationSetup/sectionEdits';
import en from '@/messages/en.json';

const mocks = vi.hoisted(() => ({ get: vi.fn(), put: vi.fn(), patch: vi.fn(), post: vi.fn(), del: vi.fn(), overlay: vi.fn() }));

vi.mock('@/lib/api/client', async (importOriginal) => {
    const actual = await importOriginal<typeof import('@/lib/api/client')>();
    return { ...actual, api: { ...actual.api, get: mocks.get, put: mocks.put, patch: mocks.patch, post: mocks.post, del: mocks.del } };
});
vi.mock('@/hooks/useOverlayHistory', () => ({
    useOverlayHistory: (open: boolean, onClose: () => void) => {
        mocks.overlay(open, onClose);
        return { requestClose: () => undefined };
    },
}));

// Far enough ahead to be a future event whenever this runs.
const START = '2090-07-03T15:00:00.000Z';
const main = storySession({ startAt: START, locationName: 'Church', locationAddress: null });
const party = storySession({ id: 'ses-party', title: 'Reception', isMain: false, isSecondary: true, displayOrder: 1, startAt: '2090-07-03T18:00:00.000Z', locationName: 'Villa' });
const wedding = (over: Partial<EventDetailResponseDto> = {}) =>
    storyEvent({
        title: 'Eleni & Nikos',
        createdAt: '2027-01-10T10:00:00Z',
        schedule: { ...storyEvent().schedule, startAt: START, endAt: null, coverageEndsAt: null, rsvpDeadline: null },
        location: { name: 'Church', address: null, mapsUrl: null },
        modules: storyModules(['save_my_date', 'rsvp', 'schedule']),
        sessions: [main],
        ...over,
    });

const copy = sectionCopy('en');
const opened = (event: EventDetailResponseDto) => readFeedLayout(null, event.theme, { promptText: '', sections: everySection(event, copy) });

function answer(event: EventDetailResponseDto, patch: EventPatchDto) {
    return {
        id: event.id,
        title: patch.title ?? event.title,
        startAt: patch.startAt ?? event.schedule.startAt,
        endAt: patch.endAt ?? event.schedule.endAt,
        timezone: event.schedule.timezone,
        rsvpDeadline: patch.rsvpDeadline ?? event.schedule.rsvpDeadline,
        locationName: patch.locationName ?? event.location.name,
        locationAddress: patch.locationAddress ?? event.location.address,
        mapsUrl: patch.mapsUrl ?? event.location.mapsUrl,
    };
}

function setup({ event = wedding(), sessions = [main] }: { event?: EventDetailResponseDto; sessions?: EventSessionResponseDto[] } = {}) {
    const client = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } });
    const wrapper = ({ children }: { children: ReactNode }) => (
        <QueryClientProvider client={client}>
            <NextIntlClientProvider locale="en" messages={en} timeZone="UTC">
                {children}
            </NextIntlClientProvider>
        </QueryClientProvider>
    );
    const onClose = vi.fn();
    const layout = opened(event);
    mocks.patch.mockImplementation(async (url: string, patch: never) =>
        url === endpoints.events.byId(event.id) ? answer(event, patch) : { ...party, ...(patch as object) },
    );
    mocks.post.mockImplementation(async (_url: string, input: object) => ({ ...party, id: 'ses-new', ...input }));
    const { result } = renderHook(() => useInvitationSetupWizard({ event, layout, sessions, account: null, canEditAccount: true, onClose }), { wrapper });
    const wizard = () => result.current;
    const next = () => act(async () => wizard().next());
    const skipTo = (index: number) => {
        while (wizard().index < index) act(() => wizard().skip());
    };
    return { wizard, next, skipTo, onClose, event };
}

const phoneBack = () => act(() => (mocks.overlay.mock.calls.at(-1) as [boolean, () => void])[1]());
const patches = () => mocks.patch.mock.calls.map(([, body]) => body as EventPatchDto);
const sentLayouts = () => mocks.put.mock.calls.map(([, body]) => body as { revision: number; document: InvitationDocument });
const text = (document: InvitationDocument) => document.sections.flatMap((section) => (section.type === 'invitation' ? [section.data.text] : []))[0];
const visible = (document: InvitationDocument, type: string) => document.sections.find((section) => section.type === type)?.visible;

beforeEach(() => {
    window.localStorage.clear();
    Object.values(mocks).forEach((mock) => mock.mockReset());
    mocks.get.mockResolvedValue({});
    mocks.del.mockResolvedValue(undefined);
    mocks.put.mockImplementation(async (_url: string, { revision }: { revision: number }) => ({ revision: revision + 1 }));
});

describe('the main button', () => {
    it('saves the names, puts them in the sections that name the partners, and moves on', async () => {
        const { wizard, next } = setup();
        act(() => wizard().draft.change({ names: ['Maria', 'John'] }));
        expect(wizard().draft.dirty).toBe(true);
        await next();
        expect(patches()).toEqual([{ title: 'Maria & John' }]);
        const contact = sentLayouts()[0].document.sections.find((section) => section.type === 'coupleContact');
        expect(contact).toMatchObject({ data: { partnerA: { name: 'Maria' }, partnerB: { name: 'John' } } });
        expect(wizard()).toMatchObject({ index: 1, error: null, draft: { dirty: false } });
    });

    it('stays with a message when the save fails, keeping what was typed, and works the second time', async () => {
        const { wizard, next } = setup();
        mocks.patch.mockRejectedValueOnce(new ApiError(500, { detail: 'down' }));
        act(() => wizard().draft.change({ names: ['Maria', 'John'] }));
        await next();
        expect(wizard().index).toBe(0);
        expect(wizard().error).toBeTruthy();
        expect(wizard().draft.values.names).toEqual(['Maria', 'John']);
        await next();
        expect(wizard()).toMatchObject({ index: 1, error: null });
    });

    it('saves once for two quick taps', async () => {
        const { wizard } = setup();
        act(() => wizard().draft.change({ names: ['Maria', 'John'] }));
        await act(async () => {
            await Promise.all([wizard().next(), wizard().next()]);
        });
        expect(patches()).toHaveLength(1);
        expect(wizard().index).toBe(1);
    });

    it('sends nothing for a step that was not touched', async () => {
        const { wizard, next, skipTo } = setup();
        skipTo(1);
        await next();
        await next();
        await next();
        expect(wizard().step).toBe('extras');
        expect(mocks.patch).not.toHaveBeenCalled();
        expect(mocks.put).not.toHaveBeenCalled();
    });

    it('saves the picked photo as the cover', async () => {
        const { wizard, next, skipTo } = setup();
        skipTo(2);
        act(() => wizard().draft.setCover({ url: 'blob:1', media: storyMedia('m-9') }));
        await next();
        expect(patches()).toEqual([{ coverMediaId: 'm-9' }]);
        expect(wizard().draft.dirty).toBe(false);
    });
});

describe('when and where', () => {
    it('adds the reception once, however many times the step is saved', async () => {
        const { wizard, next, skipTo } = setup();
        skipTo(1);
        act(() => wizard().toggleReception());
        act(() => wizard().draft.change({ reception: { ...wizard().draft.values.reception!, name: 'Garden' } }));
        await next();
        expect(mocks.post).toHaveBeenCalledTimes(1);
        expect(mocks.post.mock.calls[0][1]).toMatchObject({ isSecondary: true, locationName: 'Garden', title: 'Reception' });
        act(() => wizard().back());
        act(() => wizard().draft.change({ reception: { ...wizard().draft.values.reception!, name: 'Beach' } }));
        await next();
        expect(mocks.post).toHaveBeenCalledTimes(1);
        expect(patches().at(-1)).toMatchObject({ locationName: 'Beach' });
    });

    it('asks before a saved reception goes, and deletes it only with the step', async () => {
        const { wizard, next, skipTo } = setup({ sessions: [main, party] });
        skipTo(1);
        act(() => wizard().toggleReception());
        expect(wizard().askReception).toBe(true);
        act(() => wizard().keepReception());
        expect(wizard().draft.values.reception?.name).toBe('Villa');
        act(() => wizard().toggleReception());
        act(() => wizard().deleteReception());
        expect(mocks.del).not.toHaveBeenCalled();
        act(() => wizard().skip());
        expect(wizard().draft.values.reception?.name).toBe('Villa');
        act(() => wizard().back());
        act(() => wizard().toggleReception());
        act(() => wizard().deleteReception());
        await next();
        expect(mocks.del).toHaveBeenCalledWith(endpoints.eventSessions.byId('ses-party'));
        expect(wizard().draft.values.reception).toBeNull();
    });

    it("doesn't save a start in the past", async () => {
        const { wizard, next, skipTo } = setup();
        skipTo(1);
        act(() => wizard().draft.change({ date: '2020-01-01' }));
        await next();
        expect(wizard().schedule.problem).toBeTruthy();
        expect(wizard().index).toBe(1);
        expect(mocks.patch).not.toHaveBeenCalled();
    });

    it('sends everything again after half of it failed', async () => {
        const { wizard, next, skipTo } = setup();
        skipTo(1);
        mocks.post.mockRejectedValueOnce(new ApiError(500, {}));
        act(() => wizard().draft.change({ ceremony: { name: 'Chapel', address: '' }, reception: { time: '21:00', name: 'Garden', address: '' } }));
        await next();
        expect(wizard().index).toBe(1);
        expect(wizard().draft.dirty).toBe(true);
        await next();
        expect(wizard().index).toBe(2);
        expect(wizard().draft.dirty).toBe(false);
    });
});

describe('an event that is not a wedding', () => {
    it("starts a baptism's new reception at two, or in the evening after an afternoon one", () => {
        const { wizard } = setup({ event: wedding({ eventType: 'BAPTISM', title: 'Anna & Maria' }) });
        expect(wizard().draft.values.names).toEqual(['Anna & Maria', '']);
        act(() => wizard().draft.change({ time: '12:00' }));
        act(() => wizard().toggleReception());
        expect(wizard().draft.values.reception).toMatchObject({ time: '14:00' });
        act(() => wizard().toggleReception());
        act(() => wizard().draft.change({ time: '18:00' }));
        act(() => wizard().toggleReception());
        expect(wizard().draft.values.reception).toMatchObject({ time: '21:00' });
    });

    it("saves the graduates without the empty row, and leaves the dinner in the schedule", async () => {
        const { wizard, next, skipTo } = setup({ event: wedding({ eventType: 'GRADUATION', title: 'Graduation' }), sessions: [main, party] });
        skipTo(1);
        expect(wizard().asksReception).toBe(false);
        act(() => wizard().draft.change({ ceremony: { name: 'Hall', address: '' } }));
        await next();
        expect(patches()).toMatchObject([{ locationName: 'Hall' }]);
        expect(mocks.del).not.toHaveBeenCalled();
        expect(wizard().step).toBe('graduates');
        const cover = wizard().draft.document.sections.find((section) => section.type === 'feedCover')!.id;
        act(() => {
            const { sync } = wizard().draft.store.getState();
            sync(openNewItem(cover, 'feedCover', 'g1'));
            sync(setItemField(cover, 'feedCover', 'g1', 'name', 'Maria'));
            sync(openNewItem(cover, 'feedCover', 'g2'));
        });
        await next();
        const saved = sentLayouts()[0].document.sections.find((section) => section.id === cover);
        expect(saved).toMatchObject({ data: { graduates: [{ id: 'g1', name: 'Maria' }] } });
        expect(wizard().step).toBe('text');
    });
});

describe('the invitation', () => {
    const type = (wizard: ReturnType<typeof setup>['wizard'], value: string) =>
        act(() => wizard().draft.store.getState().sync(setSetupText(value, wizard().draft.context)));

    it('goes on top of what someone else saved meanwhile', async () => {
        const { wizard, next, skipTo, event } = setup();
        skipTo(3);
        type(wizard, 'Join us');
        const theirs = { ...opened(event).document, overrides: { ...opened(event).document.overrides, textColor: '#123456' } };
        mocks.put.mockRejectedValueOnce(new ApiError(409, { errorCode: DRAFT_REVISION_STALE_ERROR_CODE }));
        mocks.get.mockImplementation(async (url: string) =>
            url === endpoints.events.feedLayout(event.id)
                ? ({ themeSlug: null, revision: 7, document: theirs, design: null, imageUrls: {}, updatedAt: START } satisfies FeedLayoutDto)
                : {},
        );
        await next();
        expect(sentLayouts()).toHaveLength(2);
        expect(sentLayouts()[1].revision).toBe(7);
        expect(text(sentLayouts()[1].document)).toBe('Join us');
        expect(sentLayouts()[1].document.overrides.textColor).toBe('#123456');
        expect(wizard()).toMatchObject({ index: 4, draft: { dirty: false } });
    });

    it("says the invitation couldn't be saved when the second try fails too", async () => {
        const { wizard, next, skipTo } = setup();
        skipTo(3);
        type(wizard, 'Join us');
        mocks.put.mockRejectedValue(new ApiError(409, { errorCode: DRAFT_REVISION_STALE_ERROR_CODE }));
        await next();
        expect(wizard()).toMatchObject({ index: 3, error: en.FeedEditor.saveFailed });
        expect(text(wizard().draft.document)).toBe('Join us');
    });

    it('goes back to the saved text on Skip', () => {
        const { wizard, skipTo } = setup();
        skipTo(3);
        const before = text(wizard().draft.document);
        type(wizard, 'Join us');
        act(() => wizard().skip());
        expect(text(wizard().draft.document)).toBe(before);
        expect(wizard().step).toBe('extras');
    });
});

describe('extras', () => {
    const tap = (wizard: ReturnType<typeof setup>['wizard'], id: SetupExtraId) => act(() => wizard().tapExtra(id));

    it('starts with only RSVP on; the schedule comes and goes with a tap, the others open their form', () => {
        const { wizard, skipTo } = setup();
        skipTo(4);
        expect(wizard().draft.ticked).toEqual(['rsvp']);
        tap(wizard, 'program');
        expect(wizard()).toMatchObject({ form: null, draft: { ticked: ['rsvp', 'program'] } });
        tap(wizard, 'program');
        expect(wizard().draft.ticked).toEqual(['rsvp']);
        tap(wizard, 'faq');
        expect(wizard()).toMatchObject({ form: 'faq', draft: { ticked: ['rsvp', 'faq'] } });
    });

    it('keeps what was typed when Back closes the form, and Skip does nothing in one', () => {
        const { wizard, skipTo } = setup();
        skipTo(4);
        tap(wizard, 'story');
        act(() => wizard().skip());
        expect(wizard().form).toBe('story');
        phoneBack();
        expect(wizard()).toMatchObject({ form: null, index: 4, draft: { ticked: ['rsvp', 'story'] } });
        expect(mocks.put).not.toHaveBeenCalled();
    });

    it("saves the form with its check, and stays in it when it can't", async () => {
        const { wizard, next, skipTo } = setup();
        skipTo(4);
        tap(wizard, 'rsvp');
        act(() => wizard().draft.setDeadline('2090-06-01'));
        mocks.patch.mockRejectedValueOnce(new ApiError(500, {}));
        await next();
        expect(wizard().form).toBe('rsvp');
        await next();
        expect(patches().at(-1)?.rsvpDeadline).toBeTruthy();
        expect(wizard()).toMatchObject({ form: null, index: 4, ready: false });
    });

    it('hides what was left out, marks the event finished and shows the last screen', async () => {
        const { wizard, next, skipTo } = setup();
        skipTo(4);
        tap(wizard, 'faq');
        act(() => wizard().removeExtra());
        tap(wizard, 'dressCode');
        act(() => wizard().back());
        await next();
        const [{ document }] = sentLayouts();
        expect(visible(document, 'faq')).toBe(false);
        expect(visible(document, 'gallery')).toBe(false);
        expect(visible(document, 'dressCode')).toBe(true);
        expect(visible(document, 'feedRsvp')).toBe(true);
        expect(patches()).toEqual([{ brandingSettings: { invitationSetup: 'done' } }]);
        expect(wizard().ready).toBe(true);
    });
});

describe('leaving', () => {
    it('closes at once with nothing typed, and remembers it on the event and this device', () => {
        const { wizard, onClose } = setup();
        act(() => wizard().close());
        expect(onClose).toHaveBeenCalledTimes(1);
        expect(window.localStorage.getItem('storywall.invitationSetup')).toContain('closed');
    });

    it('asks when something typed is not saved', async () => {
        const { wizard, onClose } = setup();
        act(() => wizard().draft.change({ names: ['Maria', ''] }));
        act(() => wizard().close());
        expect(onClose).not.toHaveBeenCalled();
        act(() => wizard().stay());
        expect(wizard().leaving).toBe(false);
        act(() => wizard().close());
        await act(async () => wizard().leave());
        expect(onClose).toHaveBeenCalledTimes(1);
        expect(patches()).toEqual([{ brandingSettings: { invitationSetup: 'closed' } }]);
    });

    it("goes a step back with the phone's Back, and closes from the first one", () => {
        const { wizard, onClose, skipTo } = setup();
        skipTo(1);
        act(() => wizard().togglePreview());
        phoneBack();
        expect(wizard()).toMatchObject({ preview: false, index: 1 });
        phoneBack();
        expect(wizard().index).toBe(0);
        expect(onClose).not.toHaveBeenCalled();
        phoneBack();
        expect(onClose).toHaveBeenCalledTimes(1);
    });
});

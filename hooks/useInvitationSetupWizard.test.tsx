import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook } from '@testing-library/react';
import { produce } from 'immer';
import { NextIntlClientProvider } from 'next-intl';
import type { ReactNode } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { storyEvent, storyHostMember, storyMedia, storyModules, storySession } from '@/.storybook/fixtures';
import { eventKeys } from '@/hooks/useEvent';
import type { SetupRoleInput } from '@/hooks/useInvitationSetupRole';
import { useInvitationSetupWizard } from '@/hooks/useInvitationSetupWizard';
import { ApiError } from '@/lib/api/client';
import { endpoints } from '@/lib/api/endpoints';
import type { EventDetailResponseDto, EventGiftAccountResponseDto, EventPatchDto, EventSessionResponseDto, FeedLayoutDto, MemberRoleOptionDto } from '@/lib/api/types';
import type { EventWriter } from '@/lib/eventWriter';
import { testEventWriter } from '@/lib/eventWriter.testUtils';
import { readFeedLayout } from '@/lib/feedLayout';
import { everySection, starterSections } from '@/lib/feedStarterSections';
import { type CoverFrameMedia, setCoverFramePosition } from '@/lib/feedThemeFrame';
import { sectionCopy } from '@/lib/invitation/__fixtures__/sectionStart';
import type { InvitationDocument } from '@/lib/invitation/document';
import { DRAFT_REVISION_STALE_ERROR_CODE } from '@/lib/invitation/drafts';
import { SAMPLE_THEME } from '@/lib/invitation/samples';
import { invitationThemeEndpoint } from '@/lib/invitation/themePreview';
import type { SetupExtraId } from '@/lib/invitationSetup/config';
import { openNewItem, setItemField, setSetupText } from '@/lib/invitationSetup/sectionEdits';
import { OTHER_CHOICE } from '@/lib/memberRoles';
import en from '@/messages/en.json';

const mocks = vi.hoisted(() => ({ get: vi.fn(), put: vi.fn(), patch: vi.fn(), post: vi.fn(), del: vi.fn(), overlay: vi.fn() }));

vi.mock('@/lib/api/client', async (importOriginal) => {
    const actual = await importOriginal<typeof import('@/lib/api/client')>();
    return { ...actual, api: { ...actual.api, get: mocks.get, put: mocks.put, patch: mocks.patch, post: mocks.post, del: mocks.del } };
});
vi.mock('next/navigation', () => ({ useRouter: () => ({ push: vi.fn() }) }));
vi.mock('@/hooks/useOverlayHistory', () => ({
    useOverlayHistory: (open: boolean, onClose: () => void) => {
        mocks.overlay(open, onClose);
        return { requestClose: () => undefined };
    },
}));

// Far enough ahead to be a future event whenever this runs.
const START = '2090-07-03T15:00:00.000Z';
const main = storySession({ startAt: START, locationName: 'Church', locationAddress: null });
const party = storySession({
    id: 'ses-party',
    title: 'Reception',
    isMain: false,
    isSecondary: true,
    displayOrder: 1,
    startAt: '2090-07-03T18:00:00.000Z',
    locationName: 'Villa',
});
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
// every: an invitation with all the sections, instead of the ones a new event starts with.
const opened = (event: EventDetailResponseDto, every = false) =>
    readFeedLayout(null, event.theme, { promptText: '', sections: (every ? everySection : starterSections)(event, copy) });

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

// stored: the event's settings on the server, when another host has changed them since this device read the event.
type SetupOptions = {
    event?: EventDetailResponseDto;
    layout?: ReturnType<typeof opened>;
    // What the server answers for the layout's theme.
    theme?: object;
    stored?: object;
    sessions?: EventSessionResponseDto[];
    role?: SetupRoleInput | null;
    writer?: EventWriter;
    canEditAccount?: boolean;
};

type WizardProps = { event: EventDetailResponseDto; role: SetupRoleInput | null; layout?: ReturnType<typeof opened> };

function setup({
    event = wedding(),
    layout = opened(event),
    theme,
    stored = event.brandingSettings,
    sessions = [main],
    role = null,
    writer,
    canEditAccount = true,
}: SetupOptions = {}) {
    const client = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } });
    const wrapper = ({ children }: { children: ReactNode }) => (
        <QueryClientProvider client={client}>
            <NextIntlClientProvider locale="en" messages={en} timeZone="UTC">
                {children}
            </NextIntlClientProvider>
        </QueryClientProvider>
    );
    const onClose = vi.fn();
    let settings = stored;
    mocks.get.mockImplementation(async (url: string) => {
        if (theme && url === invitationThemeEndpoint(layout.themeSlug ?? '')) return theme;
        return url === endpoints.events.byId(event.id) ? { ...event, brandingSettings: settings } : {};
    });
    mocks.patch.mockImplementation(async (url: string, patch: EventPatchDto) => {
        if (url !== endpoints.events.byId(event.id)) return { ...party, ...patch };
        settings = patch.brandingSettings ?? settings;
        return answer(event, patch);
    });
    mocks.post.mockImplementation(async (_url: string, input: object) => ({ ...party, id: 'ses-new', ...input }));
    const { result, rerender, unmount } = renderHook(
        (props: WizardProps) =>
            useInvitationSetupWizard({ layout, ...props, sessions, account: null, canEditAccount, hasSwitch: true, onClose, writer }),
        { wrapper, initialProps: { event, role } as WizardProps },
    );
    const wizard = () => result.current;
    // The event as the feed reads it again meanwhile.
    const reread = (over: Partial<EventDetailResponseDto>) => rerender({ event: { ...event, ...over }, role });
    const reask = (now: SetupRoleInput | null) => rerender({ event, role: now });
    // The invitation as the feed reads it again meanwhile.
    const relayout = (now: ReturnType<typeof opened>) => rerender({ event, role, layout: now });
    const next = () => act(async () => wizard().next());
    const skipTo = (index: number) => {
        for (let step = wizard().index; step < index; step++) act(() => wizard().skip());
    };
    // The event this device goes by from then on.
    const cached = () => client.getQueryData<EventDetailResponseDto>(eventKeys.detail(event.id));
    return { wizard, next, skipTo, reread, reask, relayout, unmount, cached, onClose, event };
}

function deferred() {
    let resolve!: (value: unknown) => void;
    const promise = new Promise((done) => (resolve = done));
    return { promise, resolve };
}

const phoneBack = () => act(() => (mocks.overlay.mock.calls.at(-1) as [boolean, () => void])[1]());
const patches = () => mocks.patch.mock.calls.map(([, body]) => body as EventPatchDto);
const savedMarks = () => patches().flatMap(({ brandingSettings }) => brandingSettings ?? []);
const saved = (settings: object) => vi.waitFor(() => expect(savedMarks()).toEqual([settings]));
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

describe('the picture links', () => {
    it('follow the ones read again, while what the host typed stays', () => {
        const layout = { ...opened(wedding()), media: () => '/bg?old' };
        const { wizard, relayout } = setup({ layout });
        act(() => wizard().draft.change({ names: ['Maria', 'John'] }));
        relayout({ ...layout, media: () => '/bg?renewed' });
        expect(wizard().draft.media('bg')).toBe('/bg?renewed');
        expect(wizard().draft.values.names).toEqual(['Maria', 'John']);
    });
});

describe('the main button', () => {
    it('saves the names, puts them in the sections that name the partners, and moves on', async () => {
        const { wizard, next } = setup({ layout: opened(wedding(), true) });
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

describe("the cover photo's place in the theme's frame", () => {
    const framePhoto = (document: InvitationDocument) => document.sections.flatMap((section) => (section.type === 'feedCover' ? [section.data.framePhoto] : []))[0];
    const movePhoto = (wizard: ReturnType<typeof setup>['wizard'], media: CoverFrameMedia, imageX: number) => {
        const { store } = wizard().draft;
        const cover = store.getState().document.sections.find(({ type }) => type === 'feedCover')!;
        act(() => store.getState().edit((draft) => setCoverFramePosition(draft, cover.id, media, { imageX, imageY: 50 })));
    };

    it('is saved after a new photo, which it is kept for', async () => {
        const { wizard, next, skipTo } = setup();
        const media = storyMedia('m-9');
        const order: string[] = [];
        skipTo(2);
        act(() => wizard().draft.setCover({ url: 'blob:1', media }));
        movePhoto(wizard, media, 20);
        mocks.patch.mockImplementationOnce(async (_url: string, patch: EventPatchDto) => {
            order.push('photo');
            return answer(wedding(), patch);
        });
        mocks.put.mockImplementationOnce(async () => {
            order.push('place');
            return { revision: 1 };
        });
        await next();
        expect(order).toEqual(['photo', 'place']);
        expect(framePhoto(sentLayouts()[0].document)).toMatchObject({ coverMediaId: 'm-9', imageX: 20 });
        expect(wizard()).toMatchObject({ index: 3, error: null, draft: { dirty: false } });
    });

    it('is saved alone when only the photo moved', async () => {
        const media = storyMedia('m-1');
        const { wizard, next, skipTo } = setup({ event: wedding({ coverMedia: media }) });
        skipTo(2);
        movePhoto(wizard, media, 80);
        expect(wizard().draft.dirty).toBe(true);
        await next();
        expect(patches()).toEqual([]);
        expect(framePhoto(sentLayouts()[0].document)).toMatchObject({ coverMediaId: 'm-1', imageX: 80 });
        expect(wizard().draft.dirty).toBe(false);
    });

    it('goes back to the saved one with Skip, and nothing else does', async () => {
        const media = storyMedia('m-1');
        const { wizard, next, skipTo } = setup({ event: wedding({ coverMedia: media }) });
        skipTo(2);
        movePhoto(wizard, media, 80);
        await next();
        act(() => wizard().back());
        movePhoto(wizard, media, 10);
        act(() => wizard().draft.store.getState().sync(setSetupText('Join us', wizard().draft.context)));
        act(() => wizard().skip());
        const { document } = wizard().draft;
        expect(framePhoto(document)).toMatchObject({ imageX: 80 });
        expect(text(document)).toBe('Join us');
    });

    it('is taken away with Skip when none was saved', () => {
        const media = storyMedia('m-1');
        const { wizard, skipTo } = setup({ event: wedding({ coverMedia: media }) });
        skipTo(2);
        movePhoto(wizard, media, 80);
        act(() => wizard().skip());
        expect(framePhoto(wizard().draft.document)).toBeUndefined();
        expect(wizard().draft.dirty).toBe(false);
    });
});

const option = (roleKey: string, over: Partial<MemberRoleOptionDto> = {}): MemberRoleOptionDto => ({
    roleKey,
    label: { en: roleKey, el: roleKey },
    emoji: null,
    maxHolders: 1,
    holders: 0,
    available: true,
    ...over,
});
const askedRole = (over: Partial<SetupRoleInput['options'] & object> = {}, member = storyHostMember): SetupRoleInput => ({
    member,
    options: { allowCustom: true, customLocked: false, roles: [option('GROOM'), option('BRIDE')], ...over },
    isLoading: false,
    reload: vi.fn(),
});

describe("the host's role", () => {
    const asked = askedRole;
    const sentRoles = () =>
        mocks.put.mock.calls.filter(([url]) => url === endpoints.eventMembers.role(storyHostMember.id)).map(([, body]) => body as object);
    const pick = (wizard: ReturnType<typeof setup>['wizard'], choice: string) => act(() => wizard().role.pick(choice));

    it('is the first step, saved once when it is picked', async () => {
        const { wizard, next } = setup({ role: asked() });
        expect(wizard()).toMatchObject({ step: 'role', index: 0, canGoBack: false });
        expect(wizard().steps).toHaveLength(6);
        pick(wizard, 'GROOM');
        await next();
        expect(sentRoles()).toEqual([{ roleKey: 'GROOM' }]);
        expect(wizard().step).toBe('names');
        act(() => wizard().back());
        expect(wizard().role.choice).toBe('GROOM');
        await next();
        expect(sentRoles()).toHaveLength(1);
    });

    it('is not there when it cannot be asked', () => {
        expect(setup().wizard()).toMatchObject({ step: 'names', index: 0 });
    });

    it('can be left out', async () => {
        const { wizard, next } = setup({ role: asked() });
        await next();
        expect(wizard().step).toBe('names');
        act(() => wizard().back());
        pick(wizard, 'GROOM');
        act(() => wizard().skip());
        expect(wizard().step).toBe('names');
        expect(wizard().role.choice).toBeNull();
        expect(mocks.put).not.toHaveBeenCalled();
    });

    it("saves the host's own words, and takes empty ones for no answer", async () => {
        const { wizard, next } = setup({ role: asked() });
        pick(wizard, OTHER_CHOICE);
        await next();
        expect(mocks.put).not.toHaveBeenCalled();
        expect(wizard()).toMatchObject({ step: 'names', role: { choice: null } });
        act(() => wizard().back());
        pick(wizard, OTHER_CHOICE);
        act(() => wizard().role.type('  The  aunt '));
        await next();
        expect(sentRoles()).toEqual([{ customRole: 'The aunt' }]);
        expect(wizard().step).toBe('names');
    });

    it('stays and says why when the role was taken meanwhile', async () => {
        const { wizard, next } = setup({ role: asked() });
        pick(wizard, 'GROOM');
        mocks.put.mockRejectedValueOnce(new ApiError(409, { errorCode: 5114 }));
        await next();
        expect(wizard()).toMatchObject({ step: 'role', error: 'All 1 places for this role are taken.', role: { choice: 'GROOM' } });
        pick(wizard, 'BRIDE');
        expect(wizard().error).toBeNull();
        await next();
        expect(wizard().step).toBe('names');
    });

    it('takes back the own words that were locked meanwhile, with the note as the only message', async () => {
        const { wizard, next } = setup({ role: asked() });
        pick(wizard, OTHER_CHOICE);
        act(() => wizard().role.type('Aunt'));
        mocks.put.mockRejectedValueOnce(new ApiError(409, { errorCode: 4017 }));
        await next();
        expect(wizard()).toMatchObject({ step: 'role', error: null, role: { choice: null, customLocked: true } });
        await next();
        expect(wizard().step).toBe('names');
    });

    it('moves on when a role can no longer be set', async () => {
        const { wizard, next } = setup({ role: asked() });
        pick(wizard, 'GROOM');
        mocks.put.mockRejectedValueOnce(new ApiError(409, { errorCode: 5113 }));
        await next();
        expect(wizard()).toMatchObject({ step: 'names', error: null, role: { choice: null } });
    });

    it('drops a picked role that is gone from the list', async () => {
        const role = asked({}, { ...storyHostMember, relationshipRole: 'RETIRED' });
        const { wizard, next } = setup({ role });
        expect(wizard().role.choice).toBeNull();
        await next();
        expect(mocks.put).not.toHaveBeenCalled();
    });

    it('keeps the pick that is being saved', async () => {
        const { wizard } = setup({ role: asked() });
        pick(wizard, 'GROOM');
        const saved = deferred();
        mocks.put.mockReturnValueOnce(saved.promise);
        act(() => void wizard().next());
        pick(wizard, 'BRIDE');
        act(() => wizard().role.type('Aunt'));
        expect(wizard().role).toMatchObject({ choice: 'GROOM', customText: '' });
        await act(async () => saved.resolve(undefined));
        expect(wizard()).toMatchObject({ step: 'names', role: { choice: 'GROOM' } });
        expect(sentRoles()).toEqual([{ roleKey: 'GROOM' }]);
    });

    it('still has its roles when the question no longer applies', () => {
        const role = askedRole();
        const { wizard, reask } = setup({ role });
        reask(null);
        expect(wizard().role).toMatchObject({ options: role.options, isLoading: false, reload: role.reload });
    });

    it('can be tried again however the last try ended', () => {
        const role = { ...asked(), options: null };
        const { wizard, reask } = setup({ role });
        reask({ ...role, isLoading: true });
        expect(wizard().role).toMatchObject({ options: null, isLoading: true });
        reask(null);
        expect(wizard().role).toMatchObject({ options: null, isLoading: false, reload: role.reload });
    });

    it('asks before leaving with a role not saved yet', () => {
        const { wizard, onClose } = setup({ role: asked() });
        pick(wizard, 'GROOM');
        act(() => wizard().close());
        expect(wizard().leaving).toBe(true);
        expect(onClose).not.toHaveBeenCalled();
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
        act(() => wizard().draft.change({ ceremony: { name: 'Chapel', address: '', mapLink: '' }, reception: { time: '21:00', name: 'Garden', address: '', mapLink: '' } }));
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

    it('saves the graduates without the empty row, and leaves the dinner in the schedule', async () => {
        const { wizard, next, skipTo } = setup({ event: wedding({ eventType: 'GRADUATION', title: 'Graduation' }), sessions: [main, party] });
        skipTo(1);
        expect(wizard().asksReception).toBe(false);
        act(() => wizard().draft.change({ ceremony: { name: 'Hall', address: '', mapLink: '' } }));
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

    it('names the photo limit of an unpaid event when the save had too many', async () => {
        const { wizard, next, skipTo } = setup();
        skipTo(3);
        type(wizard, 'Join us');
        mocks.put.mockRejectedValue(new ApiError(409, { errorCode: 5233 }));
        await next();
        expect(wizard()).toMatchObject({ index: 3, error: en.InvitationEditor.photos.errors.draftFull });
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

    it("adds a section in the look of the invitation's theme", async () => {
        const [faq] = everySection(wedding(), copy).filter((section) => section.type === 'faq');
        const green = { ...faq, style: { ...faq.style, background: { kind: 'color', color: '#dfe6d8' } } };
        const theme = { slug: 'rose', design: SAMPLE_THEME, document: { ...opened(wedding()).document, sections: [green] }, assetUrls: {} };
        const { wizard, skipTo } = setup({ layout: { ...opened(wedding()), themeSlug: 'rose' }, theme });
        await vi.waitFor(() => expect(mocks.get).toHaveBeenCalledWith(invitationThemeEndpoint('rose')));
        await act(async () => undefined);
        skipTo(4);
        tap(wizard, 'faq');
        const added = wizard().draft.document.sections.find((section) => section.type === 'faq');
        expect(added?.style.background).toEqual({ kind: 'color', color: '#dfe6d8' });
    });

    // Owner, 2026-12-27: what isn't picked is not in the invitation at all, rather than in it and hidden.
    it('adds only what was picked, marks the event finished and shows the last screen', async () => {
        const { wizard, next, skipTo } = setup();
        skipTo(4);
        tap(wizard, 'faq');
        act(() => wizard().removeExtra());
        tap(wizard, 'program');
        tap(wizard, 'program');
        tap(wizard, 'dressCode');
        act(() => wizard().back());
        await next();
        const [{ document }] = sentLayouts();
        const start = opened(wedding()).document.sections.map((section) => section.type);
        expect(document.sections.map((section) => section.type).filter((type) => type !== 'dressCode')).toEqual(start);
        expect(visible(document, 'dressCode')).toBe(true);
        await saved({ invitationSetup: 'done' });
        expect(wizard().ready).toBe(true);
    });

    it('takes RSVP out when it is unticked, and a section left out of an invitation that had it', async () => {
        const { wizard, next, skipTo } = setup({ layout: opened(wedding(), true) });
        skipTo(4);
        tap(wizard, 'rsvp');
        act(() => wizard().removeExtra());
        await next();
        const types = sentLayouts()[0].document.sections.map((section) => section.type);
        expect(types).toEqual(
            opened(wedding())
                .document.sections.map((section) => section.type)
                .filter((type) => type !== 'feedRsvp'),
        );
    });

    const ask = (document: InvitationDocument, question: string) => {
        const { id } = document.sections.find((section) => section.type === 'faq')!;
        return setItemField(
            id,
            'faq',
            (document.sections.find((section) => section.id === id)!.data as { items: { id: string }[] }).items[0].id,
            'question',
            question,
        );
    };
    const questions = (document: InvitationDocument) =>
        document.sections.flatMap((section) => (section.type === 'faq' ? section.data.items.map((item) => item.question) : []));

    it('hides one the host had written in before the guide, so nothing is lost', async () => {
        const layout = opened(wedding(), true);
        const { wizard, next, skipTo } = setup({ layout: { ...layout, document: produce(layout.document, ask(layout.document, 'Parking?')) } });
        skipTo(4);
        expect(wizard().draft.ticked).toContain('faq');
        tap(wizard, 'faq');
        act(() => wizard().removeExtra());
        await next();
        const [{ document }] = sentLayouts();
        expect(visible(document, 'faq')).toBe(false);
        expect(questions(document)).toEqual(['Parking?']);
    });

    it('brings back what was typed in this visit until the end, then leaves it out', async () => {
        const { wizard, next, skipTo } = setup();
        skipTo(4);
        tap(wizard, 'faq');
        act(() => wizard().draft.store.getState().sync(ask(wizard().draft.document, 'Parking?')));
        await next();
        tap(wizard, 'faq');
        act(() => wizard().removeExtra());
        tap(wizard, 'faq');
        expect(questions(wizard().draft.document)).toEqual(['Parking?']);
        act(() => wizard().removeExtra());
        await next();
        expect(visible(sentLayouts().at(-1)!.document, 'faq')).toBeUndefined();
    });
});

describe('the partner question', () => {
    const partnerBrandingPrompt = { displayName: 'Barn Venue', noticeVersion: 'v1' };
    const asked = () => {
        const wizard = setup({ event: wedding({ partnerBrandingPrompt }) });
        wizard.skipTo(5);
        return wizard;
    };
    const answers = () => mocks.post.mock.calls.map(([url, body]) => [url, body] as [string, unknown]);
    const accepted = [endpoints.events.partnerBrandingAcceptance('evt-story'), { noticeVersion: 'v1' }];

    it('comes after the extras, which finish the guide before it', async () => {
        const { wizard, next, skipTo } = setup({ event: wedding({ partnerBrandingPrompt }) });
        skipTo(4);
        expect(wizard()).toMatchObject({ step: 'extras', isLast: false });
        await next();
        expect(wizard()).toMatchObject({
            step: 'partner',
            index: 5,
            isLast: true,
            ready: false,
            partner: { choice: null, notice: partnerBrandingPrompt },
        });
        await saved({ invitationSetup: 'done' });
    });

    it.each([
        ['accept' as const, accepted],
        ['decline' as const, [endpoints.events.partnerBrandingDecline('evt-story'), undefined]],
    ])('sends the answer and shows the last screen: %s', async (choice, sent) => {
        const { wizard, next } = asked();
        act(() => wizard().partner.pick(choice));
        await next();
        expect(answers()).toEqual([sent]);
        expect(wizard().ready).toBe(true);
    });

    it('asks nothing of the server without an answer', async () => {
        const continued = asked();
        await continued.next();
        expect(continued.wizard().ready).toBe(true);
        const skipped = asked();
        act(() => skipped.wizard().partner.pick('accept'));
        act(() => skipped.wizard().skip());
        expect(skipped.wizard().ready).toBe(true);
        expect(mocks.post).not.toHaveBeenCalled();
    });

    it('asks again with the new words when they changed meanwhile, and says nothing went wrong', async () => {
        const { wizard, next, reread } = asked();
        act(() => wizard().partner.pick('accept'));
        mocks.post.mockRejectedValueOnce(new ApiError(409, { errorCode: 5153 }));
        await next();
        expect(wizard()).toMatchObject({ step: 'partner', ready: false, error: null, partner: { choice: null } });
        const changed = { displayName: 'Barn Venue', noticeVersion: 'v2' };
        reread({ partnerBrandingPrompt: changed });
        expect(wizard().partner.notice).toEqual(changed);
        act(() => wizard().partner.pick('accept'));
        await next();
        expect(answers().at(-1)).toEqual([accepted[0], { noticeVersion: 'v2' }]);
        expect(wizard().ready).toBe(true);
    });

    it('stays with a message when the answer could not be sent', async () => {
        const { wizard, next } = asked();
        act(() => wizard().partner.pick('decline'));
        mocks.post.mockRejectedValueOnce(new ApiError(500, { detail: 'down' }));
        await next();
        expect(wizard()).toMatchObject({ step: 'partner', ready: false, partner: { choice: 'decline' } });
        expect(wizard().error).toBeTruthy();
        act(() => wizard().partner.pick('accept'));
        expect(wizard().error).toBeNull();
    });

    it('goes on when the question was settled meanwhile', async () => {
        const { wizard, next } = asked();
        act(() => wizard().partner.pick('accept'));
        mocks.post.mockRejectedValueOnce(new ApiError(404, { detail: 'gone' }));
        await next();
        expect(wizard()).toMatchObject({ ready: true, error: null, partner: { choice: null } });
    });

    it('keeps the answer that is being sent', async () => {
        const { wizard } = asked();
        act(() => wizard().partner.pick('accept'));
        const sent = deferred();
        mocks.post.mockReturnValueOnce(sent.promise);
        act(() => void wizard().next());
        act(() => wizard().partner.pick('decline'));
        expect(wizard().partner.choice).toBe('accept');
        await act(async () => sent.resolve(undefined));
        expect(wizard().ready).toBe(true);
        expect(answers()).toEqual([accepted]);
    });

    it('keeps the question on screen once it is answered, here or by another host', () => {
        const { wizard, reread } = asked();
        reread({ partnerBrandingPrompt: null });
        expect(wizard()).toMatchObject({ step: 'partner', partner: { notice: partnerBrandingPrompt } });
    });

    it('leaves a finished guide finished when it is closed here, and asks first only with an answer not sent', async () => {
        const { wizard, next, skipTo, onClose, event } = setup({ event: wedding({ partnerBrandingPrompt }) });
        skipTo(4);
        await next();
        act(() => wizard().partner.pick('accept'));
        act(() => wizard().close());
        expect(wizard().leaving).toBe(true);
        act(() => wizard().leave());
        expect(onClose).toHaveBeenCalledTimes(1);
        expect(JSON.parse(window.localStorage.getItem('storywall.invitationSetup') ?? '{}')).toEqual({ [event.id]: 'done' });
        await saved({ invitationSetup: 'done' });
    });
});

describe("the switch's tip", () => {
    const SEEN = 'storywall:feed-mode-switch-tip:seen:v1';

    it('is on the last screen, once on this device', () => {
        const first = setup();
        first.skipTo(4);
        expect(first.wizard().showsSwitchTip).toBe(false);
        expect(window.localStorage.getItem(SEEN)).toBeNull();
        act(() => first.wizard().skip());
        expect(first.wizard()).toMatchObject({ ready: true, showsSwitchTip: true });
        expect(window.localStorage.getItem(SEEN)).toBe('1');
        const second = setup();
        second.skipTo(4);
        act(() => second.wizard().skip());
        expect(second.wizard()).toMatchObject({ ready: true, showsSwitchTip: false });
    });
});

describe('leaving', () => {
    it('closes at once with nothing typed, and remembers it on the event and this device', () => {
        const { wizard, onClose } = setup();
        act(() => wizard().close());
        expect(onClose).toHaveBeenCalledTimes(1);
        expect(window.localStorage.getItem('storywall.invitationSetup')).toContain('closed');
    });

    it.each([
        ['a host who saw the roles', askedRole(), { invitationSetupAsked: [storyHostMember.id] }],
        ['nobody when the role was not asked', null, {}],
        ["nobody when the roles couldn't be loaded", { ...askedRole(), options: null }, {}],
    ])('counts as asked for their role: %s', async (_name, role, asked) => {
        const { wizard } = setup({ role });
        act(() => wizard().close());
        await saved({ invitationSetup: 'closed', ...asked });
    });

    it('keeps what another host has saved on the event since it was read', async () => {
        const { wizard, unmount } = setup({ stored: { other: 1, invitationSetup: 'done', invitationSetupAsked: ['m-2'] }, role: askedRole() });
        act(() => wizard().close());
        // The feed takes the wizard away at once.
        unmount();
        await saved({ other: 1, invitationSetup: 'done', invitationSetupAsked: ['m-2', storyHostMember.id] });
    });

    it('goes by what another host has finished, with nothing to save itself', async () => {
        const { wizard, cached } = setup({ stored: { invitationSetup: 'done' } });
        act(() => wizard().close());
        await vi.waitFor(() => expect(cached()?.brandingSettings).toEqual({ invitationSetup: 'done' }));
        expect(patches()).toEqual([]);
    });

    it("saves nothing over an event it can't read, and this device remembers", async () => {
        const { wizard, event } = setup();
        mocks.get.mockRejectedValue(new ApiError(500, {}));
        act(() => wizard().close());
        await vi.waitFor(() => expect(mocks.get).toHaveBeenCalledWith(endpoints.events.byId(event.id)));
        await act(() => new Promise((resolve) => setTimeout(resolve, 20)));
        expect(patches()).toEqual([]);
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
        await saved({ invitationSetup: 'closed' });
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

// A design someone tries with no event yet (lib/eventWriter): every save goes to its writer, none to the server.
describe('with a writer', () => {
    // It keeps what it is sent, as a trial does.
    function trial(event: EventDetailResponseDto) {
        let now = event;
        return testEventWriter({
            saveEvent: vi.fn(async ({ title, startAt, timezone, rsvpDeadline, locationName, locationAddress, mapsUrl }: EventPatchDto) => {
                now = {
                    ...now,
                    title: title ?? now.title,
                    schedule: {
                        ...now.schedule,
                        startAt: startAt ?? now.schedule.startAt,
                        timezone: timezone ?? now.schedule.timezone,
                        rsvpDeadline: rsvpDeadline ?? now.schedule.rsvpDeadline,
                    },
                    location: {
                        name: locationName ?? now.location.name,
                        address: locationAddress ?? now.location.address,
                        mapsUrl: mapsUrl ?? now.location.mapsUrl,
                    },
                };
                return now;
            }),
            createSession: vi.fn(async (input) => ({ ...party, id: 'ses-new', ...input }) as EventSessionResponseDto),
            updateSession: vi.fn(async (id, patch) => ({ ...party, id, ...patch }) as EventSessionResponseDto),
            saveGiftAccount: vi.fn(async (input) => ({ note: null, ...input }) as EventGiftAccountResponseDto),
        });
    }
    const none = { startAt: null, endAt: null, timezone: null };
    const bare = (over: Partial<EventDetailResponseDto> = {}) =>
        wedding({ title: '', schedule: { ...wedding().schedule, ...none }, location: { name: null, address: null, mapsUrl: null }, ...over });
    const nothingOnTheServer = () => {
        for (const mock of [mocks.patch, mocks.post, mocks.del, mocks.put]) expect(mock).not.toHaveBeenCalled();
    };

    it('saves the names, the date, the places, the photo and the invitation through it', async () => {
        const event = bare();
        const writer = trial(event);
        const { wizard, next } = setup({ event, sessions: [{ ...main, startAt: null }], writer });
        act(() => wizard().draft.change({ names: ['Maria', 'John'] }));
        await next();
        expect(writer.saveEvent).toHaveBeenLastCalledWith({ title: 'Maria & John' });
        act(() => wizard().draft.change({ date: '2090-07-03', time: '18:00', ceremony: { name: 'Church', address: '', mapLink: '' }, reception: { time: '21:00', name: 'Villa', address: '', mapLink: '' } }));
        await next();
        expect(writer.saveEvent).toHaveBeenLastCalledWith(expect.objectContaining({ locationName: 'Church', startAt: expect.any(String) }));
        expect(vi.mocked(writer.saveEvent).mock.lastCall?.[0]).not.toHaveProperty('endAt');
        expect(writer.createSession).toHaveBeenCalledWith(expect.objectContaining({ isSecondary: true, locationName: 'Villa' }));
        act(() => wizard().draft.setCover({ url: 'blob:1', media: storyMedia('m-9') }));
        await next();
        expect(writer.saveEvent).toHaveBeenLastCalledWith({ coverMediaId: 'm-9' });
        expect(wizard().step).toBe('text');
        // What is saved is what the wizard goes on from: nothing is left to send.
        expect(wizard()).toMatchObject({ error: null, draft: { dirty: false } });

        act(() => wizard().back());
        act(() => wizard().back());
        act(() => wizard().draft.change({ reception: { time: '22:00', name: 'Villa', address: '', mapLink: '' } }));
        await next();
        expect(writer.updateSession).toHaveBeenCalledWith('ses-new', expect.objectContaining({ startAt: expect.any(String) }));
        act(() => wizard().back());
        act(() => wizard().draft.change({ reception: null }));
        await next();
        expect(writer.deleteSession).toHaveBeenCalledWith('ses-new');
        nothingOnTheServer();
    });

    it('uploads the photo to it, and marks through it', async () => {
        vi.stubGlobal('URL', Object.assign(URL, { createObjectURL: () => 'blob:1', revokeObjectURL: () => {} }));
        const event = bare();
        const writer = { ...trial(event), uploadCover: vi.fn().mockResolvedValue(storyMedia('m-7')) };
        const { wizard, onClose } = setup({ event, writer });
        const file = new File(['x'], 'a.jpg', { type: 'image/jpeg' });
        await act(async () => wizard().cover.pick(file));
        expect(writer.uploadCover).toHaveBeenCalledWith(file);
        expect(wizard().draft.cover?.media?.id).toBe('m-7');
        act(() => wizard().close());
        act(() => wizard().leave());
        expect(writer.mark).toHaveBeenCalledWith('closed');
        expect(onClose).toHaveBeenCalledOnce();
        // Its id is no event's: this device keeps nothing under it.
        expect(window.localStorage).toHaveLength(0);
        nothingOnTheServer();
        expect(mocks.get).not.toHaveBeenCalled();
    });

    it('goes on top of what was saved meanwhile, read through it', async () => {
        const event = bare();
        const stored: FeedLayoutDto = {
            themeSlug: null,
            revision: 9,
            document: opened(event).document,
            design: null,
            imageUrls: {},
            updatedAt: '2026-11-22T10:00:00Z',
        };
        const saveLayout = vi
            .fn()
            .mockRejectedValueOnce(new ApiError(409, { errorCode: DRAFT_REVISION_STALE_ERROR_CODE }))
            .mockResolvedValue({ revision: 10 });
        const writer = { ...trial(event), saveLayout, latestLayout: vi.fn().mockResolvedValue(stored) };
        const { wizard, next, skipTo } = setup({ event, writer });
        skipTo(3);
        act(() => wizard().draft.store.getState().sync(setSetupText('Join us', wizard().draft.context)));
        await next();
        expect(saveLayout.mock.lastCall?.[0]).toMatchObject({ revision: 9 });
        expect(text(saveLayout.mock.lastCall?.[0].document)).toContain('Join us');
        nothingOnTheServer();
    });

    it('asks nothing about an account: no role, no partner, no Quiz & Polls', () => {
        const event = bare({ partnerBrandingPrompt: { displayName: 'Barn Venue', noticeVersion: 'v1' } });
        event.modules = storyModules(['save_my_date', 'rsvp', 'wishlist', 'quiz_polls']);
        const role = askedRole();
        expect(setup({ event, role }).wizard().steps).toEqual(['role', 'names', 'place', 'photo', 'text', 'extras', 'partner']);
        const { wizard } = setup({ event, role, writer: trial(event) });
        expect(wizard().steps).toEqual(['names', 'place', 'photo', 'text', 'extras']);
        expect(wizard().extras).not.toContain('quizPolls');
        expect(wizard().extras).toContain('gift');
    });

    it('lets anyone write the gift account, and saves it through the writer', async () => {
        const event = bare({ modules: storyModules(['save_my_date', 'rsvp', 'wishlist']) });
        const writer = trial(event);
        const { wizard, next, skipTo } = setup({ event, writer, canEditAccount: false });
        skipTo(4);
        act(() => wizard().tapExtra('gift'));
        expect(wizard().form).toBe('gift');
        act(() => wizard().draft.setGiftAccount({ iban: 'GR1601101250000000012300695', accountHolder: 'Anna', bankName: 'Bank' }));
        await next();
        expect(writer.saveGiftAccount).toHaveBeenCalledWith(expect.objectContaining({ iban: 'GR1601101250000000012300695', accountHolder: 'Anna' }));
        nothingOnTheServer();
    });
});

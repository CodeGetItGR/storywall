import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { storyEvent, storyHostMember, storyModules, storySession } from '@/.storybook/fixtures';
import { SetupWizard } from '@/components/feed/setup/SetupWizard';
import type { SetupRoleInput } from '@/hooks/useInvitationSetupRole';
import type { EventDetailResponseDto, EventGiftAccountResponseDto } from '@/lib/api/types';
import { readFeedLayout } from '@/lib/feedLayout';
import { EVERY_SECTION_SINCE, everySection, isNewEvent, starterSections } from '@/lib/feedStarterSections';
import { sectionCopy } from '@/lib/invitation/__fixtures__/sectionStart';
import type { InvitationDocument } from '@/lib/invitation/document';
import type { InvitationSection } from '@/lib/invitation/sections';
import { joinParents } from '@/lib/invitationSetup/parentNames';
import en from '@/messages/en.json';

const mocks = vi.hoisted(() => ({ get: vi.fn(), put: vi.fn(), patch: vi.fn(), post: vi.fn(), del: vi.fn() }));

vi.mock('@/lib/api/client', async (importOriginal) => {
    const actual = await importOriginal<typeof import('@/lib/api/client')>();
    return { ...actual, api: { ...actual.api, get: mocks.get, put: mocks.put, patch: mocks.patch, post: mocks.post, del: mocks.del } };
});
vi.mock('next/navigation', () => ({ useRouter: () => ({ push: vi.fn() }) }));
vi.mock('@/hooks/useOverlayHistory', () => ({ useOverlayHistory: () => ({ requestClose: () => undefined }) }));
// The picture has its own stories; here only what it is told to show counts.
const stage = vi.hoisted(() => ({ typing: null as { part: string | null } | null }));
vi.mock('@/components/feed/setup/SetupStage', () => ({
    SetupStage: ({ typing }: { typing: typeof stage.typing }) => {
        stage.typing = typing;
        return null;
    },
}));
vi.mock('@/hooks/useInvitationSetupPicture', () => ({ useInvitationSetupPicture: () => ({}) }));

const START = '2090-07-03T15:00:00.000Z';
const main = storySession({ startAt: START, locationName: 'Church' });
const wedding = (modules: Parameters<typeof storyModules>[0] = ['save_my_date', 'rsvp']): EventDetailResponseDto =>
    storyEvent({
        title: 'Eleni & Nikos',
        schedule: { ...storyEvent().schedule, startAt: START, endAt: null, coverageEndsAt: null, rsvpDeadline: null },
        location: { name: 'Church', address: null, mapsUrl: null },
        modules: storyModules(modules),
        sessions: [main],
    });

const TEXTS = [
    { id: 't1', body: 'Come and celebrate with us.' },
    { id: 't2', body: 'Your presence will make our day.' },
];

type SetupOptions = {
    event?: EventDetailResponseDto;
    account?: EventGiftAccountResponseDto | null;
    role?: SetupRoleInput | null;
    hasSwitch?: boolean;
    // What the host has done to the starting sections.
    written?: (sections: InvitationSection[]) => InvitationSection[];
};

const NEW_EVENT = { createdAt: EVERY_SECTION_SINCE };

function setup({ event = wedding(), account = null, role = null, hasSwitch = true, written = (sections) => sections }: SetupOptions = {}) {
    const client = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } });
    const onClose = vi.fn();
    // A new event's own start; otherwise every section, as an older one may have saved.
    const start = isNewEvent(event.createdAt) ? starterSections : everySection;
    const layout = readFeedLayout(null, event.theme, { promptText: '', sections: written(start(event, sectionCopy('en'))) });
    render(
        <QueryClientProvider client={client}>
            <NextIntlClientProvider locale="en" messages={en} timeZone="UTC">
                <SetupWizard
                    event={event}
                    layout={layout}
                    sessions={[main]}
                    account={account}
                    canEditAccount
                    role={role}
                    hasSwitch={hasSwitch}
                    onClose={onClose}
                />
            </NextIntlClientProvider>
        </QueryClientProvider>,
    );
    return { onClose };
}

const press = (name: string, role: 'button' | 'checkbox' | 'radio' = 'button') => fireEvent.click(screen.getByRole(role, { name }));
const skip = (times: number) => {
    for (let step = 0; step < times; step++) press('Skip');
};
const type = (field: HTMLElement, value: string) => fireEvent.change(field, { target: { value } });
const openExtra = (name: string) => {
    skip(4);
    press(name, 'checkbox');
};
const sent = () => (mocks.put.mock.calls.at(-1) as [string, { document: InvitationDocument }])[1].document;
const section = <T extends string>(kind: T) =>
    sent().sections.find((item) => item.type === kind) as Extract<InvitationDocument['sections'][number], { type: T }>;

class NoResize {
    observe() {}
    disconnect() {}
    unobserve() {}
}

// A phone's screen, and its keyboard: the page keeps its height and only what is seen of it shrinks, as on an iPhone.
const SCREEN = 768;
const WIDTH = 412;
const viewport = Object.assign(new EventTarget(), { height: SCREEN, scale: 1, offsetTop: 0 });
const isPhone = { matches: true, addEventListener: () => undefined, removeEventListener: () => undefined };
const shows = (width: number, height: number) =>
    act(() => {
        window.innerWidth = width;
        viewport.height = height;
        viewport.dispatchEvent(new Event('resize'));
    });
const keyboard = (open: boolean) => shows(WIDTH, open ? SCREEN - 300 : SCREEN);
const scrollIntoView = vi.fn();

beforeEach(() => {
    vi.stubGlobal('ResizeObserver', NoResize);
    vi.stubGlobal('visualViewport', viewport);
    vi.stubGlobal('matchMedia', () => isPhone);
    isPhone.matches = true;
    viewport.height = SCREEN;
    window.innerWidth = WIDTH;
    scrollIntoView.mockReset();
    Element.prototype.scrollIntoView = scrollIntoView;
    window.localStorage.clear();
    Object.values(mocks).forEach((mock) => mock.mockReset());
    mocks.get.mockImplementation(async (url: string) => (url.includes('invitation-texts') ? TEXTS : {}));
    mocks.put.mockImplementation(async (_url: string, body: { revision: number }) => ({ ...body, revision: body.revision + 1 }));
    mocks.patch.mockImplementation(async (_url: string, body: object) => ({
        id: 'evt-story',
        title: 'Eleni & Nikos',
        startAt: START,
        endAt: null,
        timezone: 'Europe/Athens',
        rsvpDeadline: null,
        ...body,
    }));
});
afterEach(cleanup);

describe('the role step', () => {
    const option = (roleKey: string, en: string, over: object = {}) => ({
        roleKey,
        label: { en, el: en },
        emoji: null,
        maxHolders: 1,
        holders: 0,
        available: true,
        ...over,
    });
    const ROLES = [option('GROOM', 'Groom', { holders: 1, available: false }), option('BRIDE', 'Bride', { emoji: '👰' }), option('FRIEND', 'Friend')];
    const asked = (over: Partial<NonNullable<SetupRoleInput['options']>> = {}): SetupRoleInput => ({
        member: storyHostMember,
        options: { allowCustom: true, customLocked: false, roles: ROLES, ...over },
        isLoading: false,
        reload: vi.fn(),
    });

    it('comes first, and saves the picked role', async () => {
        setup({ role: asked() });
        expect(screen.getByRole('heading', { name: 'Your role' })).toBeTruthy();
        expect(screen.getByRole('img', { name: 'Step 1 of 6' })).toBeTruthy();
        expect(screen.queryByRole('textbox')).toBeNull();
        press('👰 Bride', 'radio');
        expect(screen.getByRole('radio', { name: '👰 Bride' }).getAttribute('aria-checked')).toBe('true');
        press('Continue');
        await screen.findByRole('heading', { name: 'Your names' });
        expect(mocks.put.mock.calls.map(([, body]) => body as object)).toEqual([{ roleKey: 'BRIDE' }]);
    });

    it("doesn't let a full role be picked, and says so", () => {
        setup({ role: asked() });
        const groom = screen.getByRole<HTMLButtonElement>('radio', { name: 'Groom Full' });
        expect(groom.disabled).toBe(true);
    });

    it('asks for own words only once Other is picked, without the cursor in the field', () => {
        setup({ role: asked() });
        press('Other', 'radio');
        const field = screen.getByRole<HTMLInputElement>('textbox', { name: 'Type your role' });
        expect(document.activeElement).not.toBe(field);
        expect(field.maxLength).toBe(40);
        type(field, 'Aunt');
        expect(field.value).toBe('Aunt');
    });

    it('has no Other where own words are not allowed, and explains one that was locked', () => {
        setup({ role: asked({ allowCustom: false, customLocked: true }) });
        expect(screen.queryByRole('radio', { name: 'Other' })).toBeNull();
        expect(screen.queryByText(en.MemberRoles.lockedNote)).toBeNull();
        cleanup();
        setup({ role: asked({ customLocked: true }) });
        expect(screen.getByRole<HTMLButtonElement>('radio', { name: 'Other' }).disabled).toBe(true);
        expect(screen.getByText(en.MemberRoles.lockedNote)).toBeTruthy();
    });

    it('is one stop for Tab, and the arrows pick the next role that can be picked', () => {
        setup({ role: asked() });
        const stops = () => screen.getAllByRole('radio').flatMap((radio) => (radio.tabIndex === 0 ? [radio.textContent] : []));
        const arrow = (key: string) => fireEvent.keyDown(document.activeElement!, { key });
        expect(stops()).toEqual(['👰 Bride']);
        press('👰 Bride', 'radio');
        screen.getByRole('radio', { name: '👰 Bride' }).focus();
        arrow('ArrowRight');
        const friend = screen.getByRole('radio', { name: 'Friend' });
        expect(document.activeElement).toBe(friend);
        expect(friend.getAttribute('aria-checked')).toBe('true');
        expect(stops()).toEqual(['Friend']);
        arrow('ArrowDown');
        arrow('ArrowDown');
        expect(stops()).toEqual(['👰 Bride']);
    });

    it('tries again when the roles could not be loaded, and says so meanwhile', () => {
        const role = { ...asked(), options: null };
        setup({ role });
        expect(screen.queryByRole('radiogroup')).toBeNull();
        press(en.MemberRoles.loadFailed);
        expect(role.reload).toHaveBeenCalledTimes(1);
        cleanup();
        setup({ role: { ...role, isLoading: true } });
        expect(screen.getByRole('button', { name: en.MemberRoles.loading })).toBeTruthy();
        expect(screen.queryByText(en.MemberRoles.loadFailed)).toBeNull();
    });
});

describe('the end of the guide', () => {
    const TIP = "Switch between the invitation and the guests' photos and posts.";
    const asked = () => ({ ...wedding(), partnerBrandingPrompt: { displayName: 'Barn Venue', noticeVersion: 'v1' } });

    it('asks about the partner in full before the last screen', async () => {
        setup({ event: asked() });
        skip(5);
        expect(screen.getByRole('heading', { name: 'Show Barn Venue on your event?' })).toBeTruthy();
        expect(screen.getByText(/^Barn Venue is a StoryWall partner connected to your event\..*with Barn Venue\.$/)).toBeTruthy();
        press('No thanks', 'radio');
        expect(screen.getByRole('radio', { name: 'No thanks' }).getAttribute('aria-checked')).toBe('true');
        expect(screen.getByRole('radio', { name: 'Accept' }).getAttribute('aria-checked')).toBe('false');
        press('Continue');
        await screen.findByRole('heading', { name: 'Your invitation is ready' });
        expect(mocks.post).toHaveBeenCalledTimes(1);
    });

    it('explains the switch on the last screen with a picture of it, out of reach', () => {
        setup();
        skip(5);
        expect(screen.getByText(TIP)).toBeTruthy();
        expect(screen.getAllByRole('button')).toHaveLength(1);
        expect(document.querySelector('[data-feed-mode-switch]')?.closest('[inert]')).toBeTruthy();
    });

    it('says nothing of a switch the event does not have', () => {
        setup({ hasSwitch: false });
        skip(5);
        expect(screen.getByRole('heading', { name: 'Your invitation is ready' })).toBeTruthy();
        expect(screen.queryByText(TIP)).toBeNull();
        expect(document.querySelector('[data-feed-mode-switch]')).toBeNull();
    });
});

describe('the setup wizard', () => {
    it('saves the typed names, then asks when and where with the title focused', async () => {
        setup();
        const [first, second] = screen.getAllByRole('textbox', { name: 'Name' });
        type(first, 'Maria');
        type(second, 'John');
        press('Continue');
        const title = await screen.findByRole('heading', { name: 'When and where' });
        expect(mocks.patch.mock.calls[0][1]).toEqual({ title: 'Maria & John' });
        await waitFor(() => expect(document.activeElement).toBe(title));
        expect(screen.getByRole('img', { name: 'Step 2 of 5' })).toBeTruthy();
    });

    it('opens on the title, so no keyboard comes up by itself', async () => {
        setup();
        const title = screen.getByRole('heading', { name: 'Your names' });
        await waitFor(() => expect(document.activeElement).toBe(title));
    });

    it('shows the reception when it is ticked, without the cursor in it', async () => {
        setup();
        await waitFor(() => expect(document.activeElement).toBe(screen.getByRole('heading', { name: 'Your names' })));
        skip(1);
        const toggle = screen.getByRole('checkbox', { name: 'There is a reception afterwards' });
        toggle.focus();
        fireEvent.click(toggle);
        const group = screen.getByRole('group', { name: 'Reception' });
        await waitFor(() => expect(scrollIntoView.mock.contexts).toContain(group));
        expect(document.activeElement).toBe(toggle);
        expect(within(screen.getByRole('group', { name: 'Ceremony' })).getByRole('textbox', { name: 'Venue name' })).toHaveValue('Church');
        expect((screen.getAllByLabelText('Time')[1] as HTMLInputElement).value).toBe('21:00');
    });

    it("writes a ready text, and keeps the host's own while they look at the ready ones", async () => {
        setup();
        skip(3);
        await screen.findByRole('radio', { name: TEXTS[0].body });
        press('Write your own', 'radio');
        type(screen.getByRole('textbox', { name: 'Write your own' }), 'Our own words');
        press(TEXTS[1].body, 'radio');
        expect(screen.queryByRole('textbox', { name: 'Write your own' })).toBeNull();
        press('Write your own', 'radio');
        expect((screen.getByRole('textbox', { name: 'Write your own' }) as HTMLTextAreaElement).value).toBe('Our own words');
        press('Continue');
        await screen.findByRole('heading', { name: 'What else would you like to show?' });
        expect(section('invitation')).toMatchObject({ visible: true, data: { text: 'Our own words' } });
    });

    it('goes straight to the writing box when there are no ready texts', async () => {
        const answer = mocks.get.getMockImplementation();
        mocks.get.mockImplementation((path: string, ...rest: unknown[]) =>
            path.includes('invitation-texts') ? Promise.resolve([]) : answer?.(path, ...rest),
        );
        setup();
        skip(3);
        type(await screen.findByRole('textbox', { name: 'Write your own' }), 'Our own words');
        expect(screen.queryByRole('radio')).toBeNull();
        press('Continue');
        await screen.findByRole('heading', { name: 'What else would you like to show?' });
        expect(section('invitation')).toMatchObject({ visible: true, data: { text: 'Our own words' } });
    });

    // Owner, 2026-12-27.
    it('has a tile for each tool of the event, which only comes and goes', async () => {
        setup({ event: { ...wedding(['save_my_date', 'rsvp', 'wishbook', 'playlist', 'quiz_polls']), ...NEW_EVENT } });
        skip(4);
        const tile = (name: string) => screen.getByRole('checkbox', { name });
        // The invitation has no Playlist section, though the event has the tool.
        expect(screen.queryByRole('checkbox', { name: 'Playlist' })).toBeNull();
        for (const name of ['Wishbook', 'Quiz & Polls']) {
            expect(tile(name).getAttribute('aria-checked')).toBe('false');
            expect(within(tile(name)).getByAltText(name).getAttribute('src')).toMatch(/^\/icons\/modules\//);
        }
        press('Wishbook', 'checkbox');
        press('Quiz & Polls', 'checkbox');
        press('Quiz & Polls', 'checkbox');
        expect(tile('Wishbook').getAttribute('aria-checked')).toBe('true');
        expect(tile('Quiz & Polls').getAttribute('aria-checked')).toBe('false');
        press('Continue');
        await waitFor(() => expect(mocks.put).toHaveBeenCalled());
        const tools = sent().sections.flatMap((item) => (item.type === 'feedModule' ? [item.data.module] : []));
        expect(tools).toEqual(['wishbook']);
    });

    it('has no tile for a tool the event has not got', () => {
        setup();
        skip(4);
        expect(screen.queryByRole('checkbox', { name: 'Wishbook' })).toBeNull();
    });

    it("opens an extra's form on its title, saves it, and goes back to its tile", async () => {
        setup();
        openExtra('Best man & maid of honour');
        const title = screen.getByRole('heading', { name: 'Best man & maid of honour' });
        await waitFor(() => expect(document.activeElement).toBe(title));
        type(screen.getByRole('textbox', { name: 'Full name' }), 'Anna');
        press('Done');
        const tile = await screen.findByRole('checkbox', { name: 'Best man & maid of honour' });
        expect(tile.getAttribute('aria-checked')).toBe('true');
        await waitFor(() => expect(document.activeElement).toBe(tile));
        expect(section('weddingSponsors').data.sponsors.map((sponsor) => sponsor.name)).toEqual(['Anna']);
    });

    it('takes the sponsors one field at a time, with a bin beside each once there are several', async () => {
        setup();
        openExtra('Best man & maid of honour');
        const fields = () => screen.getAllByRole('textbox', { name: 'Full name' });
        const bins = () => within(screen.getByRole('list')).queryAllByRole('button', { name: 'Remove' });
        // Nobody is typed yet: that is the new one.
        press('Add person');
        expect(fields()).toHaveLength(1);
        expect(bins()).toHaveLength(0);
        type(fields()[0], 'Papadopoulou, Anna');
        press('Add person');
        await waitFor(() => expect(document.activeElement).toBe(fields()[1]));
        type(fields()[1], 'Petros');
        press('Add person');
        type(fields()[2], 'Kostas');
        fireEvent.click(bins()[1]);
        expect(fields().map((field) => (field as HTMLInputElement).value)).toEqual(['Papadopoulou, Anna', 'Kostas']);
        expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Add person' }));
        press('Add person');
        press('Done');
        await screen.findByRole('checkbox', { name: 'Best man & maid of honour' });
        expect(section('weddingSponsors').data.sponsors.map((sponsor) => sponsor.name)).toEqual(['Papadopoulou, Anna', 'Kostas']);
    });

    it("asks for a baby's parents, godparents and one contact", async () => {
        setup({ event: { ...wedding(), eventType: 'BAPTISM', title: 'Alexandros' } });
        expect(screen.getByRole('heading', { name: "Your baby's name" })).toBeTruthy();
        expect(screen.getByRole('textbox', { name: 'Name' })).toHaveProperty('value', 'Alexandros');
        skip(1);
        expect(screen.getByRole('heading', { name: 'Church' })).toBeTruthy();
        expect(screen.getByRole('checkbox', { name: 'There is a reception afterwards' })).toBeTruthy();
        skip(1);
        expect(screen.getByRole('heading', { name: "Your baby's photo" })).toBeTruthy();
        skip(2);
        press('Parents', 'checkbox');
        type(screen.getByRole('textbox', { name: 'Dad' }), 'Nikos');
        type(screen.getByRole('textbox', { name: 'Mom' }), 'Eleni');
        press('Done');
        fireEvent.click(await screen.findByRole('checkbox', { name: 'Godparents' }));
        type(screen.getByRole('textbox', { name: 'Full name' }), 'Petros');
        press('Add godparent');
        expect(screen.getAllByRole('textbox', { name: 'Full name' })).toHaveLength(2);
        press('Done');
        fireEvent.click(await screen.findByRole('checkbox', { name: 'Contact' }));
        type(screen.getByRole('textbox', { name: 'Phone' }), '6900000000');
        press('Done');
        await screen.findByRole('checkbox', { name: 'Contact' });
        expect(section('parentsPhoto').data).toMatchObject({ parentA: { name: 'Nikos' }, parentB: { name: 'Eleni' } });
        expect(section('godparents').data.godparents.map((person) => person.name)).toEqual(['Petros']);
        expect(section('contact').data.phone).toBe('6900000000');
    });

    it('asks a graduation for one place and its graduates', async () => {
        setup({ event: { ...wedding(), eventType: 'GRADUATION', title: 'Our graduation' } });
        expect(screen.getByRole('heading', { name: 'Event name' })).toBeTruthy();
        skip(1);
        expect(screen.getByRole('heading', { name: 'Ceremony location' })).toBeTruthy();
        expect(screen.queryByRole('checkbox')).toBeNull();
        skip(1);
        expect(screen.getByRole('heading', { name: 'Graduates' })).toBeTruthy();
        type(screen.getByRole('textbox', { name: 'Name' }), 'Maria');
        type(screen.getByRole('textbox', { name: 'Degree' }), 'Law');
        press('Add graduate');
        // The first folds, and the new one is open.
        expect(screen.getByRole('button', { name: /Maria/ })).toBeTruthy();
        expect(screen.getAllByRole('textbox', { name: 'Name' })).toHaveLength(1);
        press('Continue');
        await waitFor(() => expect(section('feedCover').data.graduates).toMatchObject([{ name: 'Maria', degree: 'Law' }]));
    });

    // Owner, 2026-12-27: bride and groom, photos, names and parents in one section.
    it('fills in the couple in one form: who is who, a photo and the parents of each', async () => {
        setup({ event: { ...wedding(), ...NEW_EVENT } });
        skip(4);
        expect(screen.queryByRole('checkbox', { name: 'Parents' })).toBeNull();
        press('The couple', 'checkbox');
        const person = (name: string) => within(screen.getByRole('group', { name }));
        expect(person('Eleni').getByRole('radio', { name: 'The bride' }).getAttribute('aria-checked')).toBe('true');
        expect(person('Nikos').getByRole('radio', { name: 'The groom' }).getAttribute('aria-checked')).toBe('true');
        expect(person('Eleni').getByLabelText('Photo: Eleni')).toBeTruthy();
        const above = person('Eleni').getByRole('radiogroup').compareDocumentPosition(person('Eleni').getByText('Eleni'));
        expect(above & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
        type(person('Eleni').getByRole('textbox', { name: 'Dad' }), 'George ');
        type(person('Eleni').getByRole('textbox', { name: 'Mom' }), 'Anna');
        type(person('Nikos').getByRole('textbox', { name: 'Dad' }), 'Petros');
        type(person('Nikos').getByRole('textbox', { name: 'Mom' }), 'Sofia');
        press('Done');
        await screen.findByRole('checkbox', { name: 'The couple' });
        expect(section('coupleProfiles').data).toMatchObject({
            partnerA: { name: 'Eleni', role: 'The bride', familyLabel: 'Family', familyNames: 'George & Anna' },
            partnerB: { name: 'Nikos', role: 'The groom', familyLabel: 'Family', familyNames: 'Petros & Sofia' },
        });
    });

    it("keeps a parent's name in its own field, alone or not", async () => {
        setup({ event: { ...wedding(), ...NEW_EVENT } });
        openExtra('The couple');
        const values = () =>
            ['Dad', 'Mom'].map(
                (name) => (within(screen.getByRole('group', { name: 'Eleni' })).getByRole('textbox', { name }) as HTMLInputElement).value,
            );
        type(within(screen.getByRole('group', { name: 'Eleni' })).getByRole('textbox', { name: 'Mom' }), 'Anna');
        expect(values()).toEqual(['', 'Anna']);
        press('Done');
        fireEvent.click(await screen.findByRole('checkbox', { name: 'The couple' }));
        expect(values()).toEqual(['', 'Anna']);
        expect(section('coupleProfiles').data.partnerA.familyNames.trim()).toBe('Anna');
    });

    it("finds a lone second parent in the second field when the guide opens again", () => {
        setup({
            written: (sections) =>
                sections.map((item) =>
                    item.type === 'coupleProfiles'
                        ? { ...item, data: { ...item.data, partnerA: { ...item.data.partnerA, familyNames: joinParents(['', 'Anna']) } } }
                        : item,
                ),
        });
        openExtra('The couple');
        const field = (name: string) => within(screen.getByRole('group', { name: 'Eleni' })).getByRole('textbox', { name }) as HTMLInputElement;
        expect([field('Dad').value, field('Mom').value]).toEqual(['', 'Anna']);
    });

    it('says a photo can be changed once there is one', () => {
        setup({
            written: (sections) =>
                sections.map((item) =>
                    item.type === 'coupleProfiles'
                        ? { ...item, data: { ...item.data, partnerA: { ...item.data.partnerA, photo: { source: 'media', mediaId: 'm1' } } } }
                        : item,
                ),
        });
        openExtra('The couple');
        const photo = (name: string) => within(screen.getByRole('group', { name })).getByLabelText(/photo/i).closest('label')?.textContent;
        expect([photo('Eleni'), photo('Nikos')]).toEqual(['Change photo', 'Photo']);
    });

    it('swaps the bride and the groom with one tap, and lets both be the same', () => {
        setup({ event: { ...wedding(), ...NEW_EVENT } });
        openExtra('The couple');
        const pick = (name: string, heading: string) =>
            fireEvent.click(within(screen.getByRole('group', { name })).getByRole('radio', { name: heading }));
        const headings = () =>
            ['Eleni', 'Nikos'].map(
                (name) =>
                    within(screen.getByRole('group', { name }))
                        .getAllByRole('radio')
                        .find((radio) => radio.ariaChecked === 'true')?.textContent,
            );
        pick('Eleni', 'The groom');
        expect(headings()).toEqual(['The groom', 'The bride']);
        pick('Nikos', 'The groom');
        expect(headings()).toEqual(['The groom', 'The groom']);
    });

    it('takes an extra off from its form', () => {
        setup();
        openExtra('Best man & maid of honour');
        press('Remove');
        expect(screen.getByRole('checkbox', { name: 'Best man & maid of honour' }).getAttribute('aria-checked')).toBe('false');
    });

    it('keeps one question open at a time, and saves only the filled ones', async () => {
        setup();
        openExtra('FAQ');
        expect(screen.getAllByRole('textbox', { name: 'Question' })).toHaveLength(1);
        type(screen.getByRole('textbox', { name: 'Question' }), 'Is there parking?');
        type(screen.getByRole('textbox', { name: 'Answer' }), 'Yes');
        press('Add question');
        expect((screen.getByRole('textbox', { name: 'Question' }) as HTMLInputElement).value).toBe('');
        // The open one is still empty: no second new one.
        press('Add question');
        expect(screen.getAllByRole('listitem')).toHaveLength(2);
        press('Done');
        await screen.findByRole('checkbox', { name: 'FAQ' });
        expect(section('faq').data.items.map((item) => item.question)).toEqual(['Is there parking?']);
    });

    it('puts the cursor in a new question, and only on the row of one opened again', async () => {
        setup();
        openExtra('FAQ');
        type(screen.getByRole('textbox', { name: 'Question' }), 'Is there parking?');
        press('Add question');
        await waitFor(() => expect(document.activeElement).toBe(screen.getByRole('textbox', { name: 'Question' })));
        fireEvent.click(screen.getByRole('button', { name: /Is there parking/ }));
        const question = screen.getByRole('textbox', { name: 'Question' });
        expect(question).toHaveValue('Is there parking?');
        await waitFor(() => expect(document.activeElement).toBe(question.closest('li')));
    });

    it("saves a place to stay's map link, phone, email and website", async () => {
        setup();
        openExtra('Accommodation');
        type(screen.getByRole('textbox', { name: 'Place name' }), 'Hotel Aegli');
        type(screen.getByRole('textbox', { name: 'Google Maps link' }), 'maps.app.goo.gl/aegli');
        type(screen.getByRole('textbox', { name: 'Phone' }), '2101234567');
        type(screen.getByRole('textbox', { name: 'Email' }), 'info@aegli.gr');
        type(screen.getByRole('textbox', { name: 'Website' }), 'aegli.gr');
        press('Done');
        await screen.findByRole('checkbox', { name: 'Accommodation' });
        expect(section('accommodation').data.items).toMatchObject([
            {
                name: 'Hotel Aegli',
                address: '',
                mapUrl: 'https://maps.app.goo.gl/aegli',
                phone: '2101234567',
                email: 'info@aegli.gr',
                website: 'https://aegli.gr',
            },
        ]);
    });

    it('takes a place to stay with only a phone, and says when its website is not a link', async () => {
        setup();
        openExtra('Accommodation');
        type(screen.getByRole('textbox', { name: 'Phone' }), '2101234567');
        const website = screen.getByRole('textbox', { name: 'Website' }) as HTMLInputElement;
        fireEvent.focus(website);
        type(website, 'aegli');
        // Not while it is being typed.
        expect(screen.queryByRole('alert')).toBeNull();
        expect(website.validity.valid).toBe(false);
        fireEvent.blur(website);
        expect(within(website.closest('label') as HTMLElement).getByRole('alert')).toBeTruthy();
        type(website, '');
        expect(website.validity.valid).toBe(true);
        press('Done');
        await screen.findByRole('checkbox', { name: 'Accommodation' });
        expect(section('accommodation').data.items).toMatchObject([{ name: '', phone: '2101234567', website: '' }]);
    });

    it('never keeps the first half of a website that turned out not to be a link', async () => {
        setup();
        openExtra('Accommodation');
        type(screen.getByRole('textbox', { name: 'Place name' }), 'Hotel Aegli');
        const website = screen.getByRole('textbox', { name: 'Website' });
        type(website, 'www.aegli');
        type(website, 'www.aegli,gr');
        // Back, without Done.
        press('Back');
        press('Accommodation', 'checkbox');
        fireEvent.click(screen.getByRole('button', { name: /Hotel Aegli/ }));
        expect(screen.getByRole('textbox', { name: 'Website' })).toHaveValue('');
    });

    it.each([
        ['Email', 'info@'],
        ['Website', 'aegli'],
    ])('keeps a place to stay open while its %s is not right', (name, typed) => {
        setup();
        openExtra('Accommodation');
        type(screen.getByRole('textbox', { name: 'Place name' }), 'Hotel Aegli');
        const field = screen.getByRole('textbox', { name });
        type(field, typed);
        press('Add place to stay');
        expect(screen.getAllByRole('listitem')).toHaveLength(1);
        expect(field).toBeInTheDocument();
        expect(field).toHaveValue(typed);
        type(field, '');
        press('Add place to stay');
        expect(screen.getAllByRole('listitem')).toHaveLength(2);
    });

    describe('while the phone keyboard is open', () => {
        const sheet = () => document.querySelector('[data-setup-body]')?.parentElement;
        const focus = (field: HTMLElement) => act(() => field.focus());
        const fields = () => screen.getAllByRole('textbox', { name: 'Name' }) as HTMLInputElement[];

        it('leaves only the field being typed in, and brings the form back with the keyboard gone', () => {
            setup();
            focus(fields()[0]);
            expect(stage.typing).toBeNull();
            expect(screen.getByRole('button', { name: 'Continue' })).toBeTruthy();
            keyboard(true);
            expect(stage.typing).toEqual({ part: 'cover-title' });
            expect(screen.queryByRole('button', { name: 'Continue' })).toBeNull();
            expect(document.querySelectorAll('[data-setup-typed]')).toHaveLength(1);
            expect(fields()[0]).toHaveAttribute('data-setup-typed');
            expect(document.activeElement).toBe(fields()[0]);
            keyboard(false);
            expect(stage.typing).toBeNull();
            expect(screen.getByRole('button', { name: 'Continue' })).toBeTruthy();
            expect(document.activeElement).toBe(fields()[0]);
            expect(scrollIntoView.mock.contexts).toContain(fields()[0]);
        });

        it('goes from field to field with the arrow, and closes the keyboard after the last', () => {
            setup();
            focus(fields()[0]);
            keyboard(true);
            press('Next');
            expect(document.activeElement).toBe(fields()[1]);
            expect(fields()[1]).toHaveAttribute('data-setup-typed');
            expect(fields()[0]).not.toHaveAttribute('data-setup-typed');
            press('Done');
            expect(document.activeElement).not.toBe(fields()[1]);
            // The keyboard is still sliding away: the form waits for it.
            expect(stage.typing).not.toBeNull();
            keyboard(false);
            expect(stage.typing).toBeNull();
        });

        it("does the same with the keyboard's own button, and sends nothing", () => {
            setup();
            focus(fields()[0]);
            keyboard(true);
            expect(fields()[0].enterKeyHint).toBe('next');
            fireEvent.keyDown(fields()[0], { key: 'Enter' });
            expect(document.activeElement).toBe(fields()[1]);
            expect(fields()[1].enterKeyHint).toBe('done');
            fireEvent.keyDown(fields()[1], { key: 'Enter' });
            expect(document.activeElement).not.toBe(fields()[1]);
            expect(mocks.patch).not.toHaveBeenCalled();
        });

        it('leaves Enter to send the step where no phone keyboard is open', () => {
            setup();
            focus(fields()[0]);
            // Not taken: the browser sends the form.
            expect(fireEvent.keyDown(fields()[0], { key: 'Enter' })).toBe(true);
            expect(document.activeElement).toBe(fields()[0]);
        });

        it('goes on with Enter on a tablet turned upright with the keyboard open', () => {
            isPhone.matches = false;
            setup();
            focus(fields()[0]);
            keyboard(true);
            isPhone.matches = true;
            shows(SCREEN, 600);
            expect(stage.typing).not.toBeNull();
            expect(fireEvent.keyDown(fields()[0], { key: 'Enter' })).toBe(false);
            expect(document.activeElement).toBe(fields()[1]);
        });

        it('keeps Enter for a new line in a longer text', () => {
            setup();
            openExtra('FAQ');
            const answer = screen.getByRole('textbox', { name: 'Answer' });
            focus(answer);
            keyboard(true);
            expect(fireEvent.keyDown(answer, { key: 'Enter' })).toBe(true);
            expect(document.activeElement).toBe(answer);
        });

        it('passes over a date or a time, which have their own pickers', () => {
            setup();
            skip(1);
            press('There is a reception afterwards', 'checkbox');
            const [, address] = within(screen.getByRole('group', { name: 'Reception' })).getAllByRole('textbox');
            focus(within(screen.getByRole('group', { name: 'Reception' })).getByRole('textbox', { name: 'Venue name' }));
            keyboard(true);
            expect(stage.typing).toEqual({ part: 'reception' });
            press('Next');
            expect(document.activeElement).toBe(address);
            keyboard(false);
            focus(screen.getByLabelText('Date'));
            expect(stage.typing).toBeNull();
        });

        it('says which part of the invitation is being filled in', () => {
            setup();
            openExtra('Accommodation');
            focus(screen.getByRole('textbox', { name: 'Place name' }));
            keyboard(true);
            type(screen.getByRole('textbox', { name: 'Place name' }), 'Hotel Aegli');
            expect(stage.typing?.part).toMatch(/^items\..+\.name$/);
            for (const field of ['address', 'mapUrl', 'phone', 'email', 'website']) {
                press('Next');
                expect(stage.typing?.part).toMatch(new RegExp(`^items\\..+\\.${field}$`));
            }
        });

        it('stays with the field when the phone is turned, until the keyboard is gone', () => {
            setup();
            focus(fields()[0]);
            keyboard(true);
            shows(SCREEN, 160);
            expect(stage.typing).not.toBeNull();
            press('Next');
            expect(document.activeElement).toBe(fields()[1]);
            expect(stage.typing).not.toBeNull();
            shows(SCREEN, WIDTH);
            expect(stage.typing).toBeNull();
            shows(SCREEN, 160);
            expect(stage.typing).not.toBeNull();
        });

        it('waits for the keyboard to slide away when the host taps the picture', () => {
            setup();
            focus(fields()[0]);
            keyboard(true);
            const picture = document.createElement('div');
            picture.tabIndex = 0;
            document.querySelector('[data-setup-body]')?.closest('form')?.parentElement?.before(picture);
            focus(picture);
            expect(stage.typing).not.toBeNull();
            keyboard(false);
            expect(stage.typing).toBeNull();
        });

        it('shows the whole of the next step when the step changes', async () => {
            setup();
            focus(fields()[0]);
            press('Continue');
            keyboard(true);
            const title = () => document.querySelector('[data-setup-title]');
            // What is hidden takes no focus in a browser.
            const seen: boolean[] = [];
            document.addEventListener('focusin', ({ target }) => target === title() && seen.push(!title()?.closest('.hidden')), { once: true });
            await waitFor(() => expect(title()).toHaveTextContent(en.InvitationSetup.steps.place));
            expect(stage.typing).toBeNull();
            expect(document.activeElement).toBe(title());
            expect(seen).toEqual([true]);
        });

        it('changes nothing beside the picture on a wide screen', () => {
            isPhone.matches = false;
            setup();
            focus(fields()[0]);
            // Its button still sends the step, so it doesn't say "next".
            expect(fields()[0].enterKeyHint).toBeFalsy();
            keyboard(true);
            expect(stage.typing).toBeNull();
            expect(sheet()).toBeTruthy();
            expect(screen.getByRole('button', { name: 'Continue' })).toBeTruthy();
        });
    });

    it('does not send an IBAN that cannot be right', () => {
        setup();
        openExtra('Gift');
        const iban = screen.getByRole('textbox', { name: /IBAN/ }) as HTMLInputElement;
        type(iban, 'GR00 0000');
        expect(within(iban.closest('label') as HTMLElement).getByRole('alert')).toBeTruthy();
        expect(iban.validity.valid).toBe(false);
        press('Done');
        expect(mocks.put).not.toHaveBeenCalled();
        type(iban, 'GR1601101250000000012300695');
        expect(iban.validity.valid).toBe(true);
    });

    it("saves the event's own gift account where it has one", async () => {
        setup({ event: wedding(['save_my_date', 'rsvp', 'wishlist']) });
        openExtra('Gift');
        type(screen.getByRole('textbox', { name: 'Account holder' }), 'Eleni G.');
        type(screen.getByRole('textbox', { name: 'Bank name' }), 'Bank');
        type(screen.getByRole('textbox', { name: 'IBAN' }), 'GR1601101250000000012300695');
        press('Done');
        await waitFor(() =>
            expect(mocks.put).toHaveBeenCalledWith(expect.stringContaining('gift-account'), expect.objectContaining({ accountHolder: 'Eleni G.' })),
        );
    });

    it('asks before closing with something typed, and closes at once without', () => {
        const { onClose } = setup();
        type(screen.getAllByRole('textbox', { name: 'Name' })[0], 'Maria');
        press('Close');
        expect(onClose).not.toHaveBeenCalled();
        cleanup();
        const second = setup();
        press('Close');
        expect(second.onClose).toHaveBeenCalledOnce();
    });

    it('goes back from the preview to the step', () => {
        setup();
        press('Preview');
        expect(screen.getByRole('button', { name: 'Preview' }).getAttribute('aria-pressed')).toBe('true');
        press('Continue');
        expect(screen.getByRole('heading', { name: 'Your names' })).toBeTruthy();
        expect(mocks.patch).not.toHaveBeenCalled();
    });
});

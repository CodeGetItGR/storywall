import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { storyEvent, storyHostMember, storyModules } from '@/.storybook/fixtures';
import { InvitationSetup } from '@/components/feed/setup/InvitationSetup';
import { eventKeys } from '@/hooks/useEvent';
import { ApiError } from '@/lib/api/client';
import { endpoints } from '@/lib/api/endpoints';
import { readFeedLayout } from '@/lib/feedLayout';
import { everySection } from '@/lib/feedStarterSections';
import { newerFeedLayout } from '@/lib/invitation/__fixtures__/newerLayout';
import { sectionCopy } from '@/lib/invitation/__fixtures__/sectionStart';
import en from '@/messages/en.json';

const mocks = vi.hoisted(() => ({ get: vi.fn(), layout: {} as object, member: {} as object }));

vi.mock('@/lib/api/client', async (importOriginal) => {
    const actual = await importOriginal<typeof import('@/lib/api/client')>();
    return { ...actual, api: { ...actual.api, get: mocks.get } };
});
vi.mock('@/hooks/useAuth', () => ({ useAuth: () => ({ isAuthenticated: true }) }));
vi.mock('@/hooks/useFeedLayout', () => ({ useFeedLayout: () => mocks.layout }));
vi.mock('@/hooks/useIsPrimaryHost', () => ({ useIsPrimaryHost: () => true }));
vi.mock('@/hooks/useOverlayHistory', () => ({ useOverlayHistory: () => ({ requestClose: () => undefined }) }));
vi.mock('@/providers/EventProvider', () => ({ useActiveMember: () => mocks.member }));
// The picture has its own stories.
vi.mock('@/components/feed/setup/SetupStage', () => ({ SetupStage: () => null }));
vi.mock('@/hooks/useInvitationSetupPicture', () => ({ useInvitationSetupPicture: () => ({}) }));

const event = storyEvent({ title: 'Eleni & Nikos', modules: storyModules(['save_my_date', 'member_roles']) });
const ROLES = {
    allowCustom: false,
    customLocked: false,
    roles: [{ roleKey: 'BRIDE', label: { en: 'Bride', el: 'Νύφη' }, emoji: null, maxHolders: 1, holders: 0, available: true }],
};

// Each request for the roles, answered by the test.
let asked: { answer: (roles: typeof ROLES) => void; fail: () => void }[] = [];
// Queries tell their readers a moment later.
const settle = (change: () => void) =>
    act(async () => {
        change();
        await new Promise((resolve) => setTimeout(resolve, 20));
    });
const answerLast = (how: 'answer' | 'fail') => settle(() => (how === 'fail' ? asked.at(-1)?.fail() : asked.at(-1)?.answer(ROLES)));

async function open() {
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    // The feed has loaded the event by then.
    client.setQueryData(eventKeys.detail(event.id), event);
    render(
        <QueryClientProvider client={client}>
            <NextIntlClientProvider locale="en" messages={en} timeZone="UTC">
                <InvitationSetup event={event} hasSwitch onClose={vi.fn()} />
            </NextIntlClientProvider>
        </QueryClientProvider>,
    );
    await vi.waitFor(() => expect(asked).toHaveLength(1));
    return client;
}

const press = (name: string) => fireEvent.click(screen.getByRole('button', { name }));

beforeEach(() => {
    asked = [];
    vi.stubGlobal(
        'ResizeObserver',
        class {
            observe() {}
            disconnect() {}
            unobserve() {}
        },
    );
    vi.stubGlobal('matchMedia', () => ({ matches: true, addEventListener: () => undefined, removeEventListener: () => undefined }));
    mocks.member = storyHostMember;
    mocks.layout = { ...readFeedLayout(null, event.theme, { promptText: '', sections: everySection(event, sectionCopy('en')) }), isLoaded: true };
    mocks.get.mockReset();
    mocks.get.mockImplementation((url: string) => {
        if (url === endpoints.events.byId(event.id)) return Promise.resolve(event);
        if (!url.includes('member-roles')) return Promise.resolve([]);
        return new Promise((resolve, reject) => {
            asked.push({ answer: resolve, fail: () => reject(new ApiError(500, {})) });
        });
    });
});
afterEach(cleanup);

describe('the setup wizard while it loads', () => {
    it("never opens on an invitation it can't read", async () => {
        mocks.layout = { ...readFeedLayout(newerFeedLayout(), event.theme), isLoaded: true };
        await open();
        await answerLast('answer');
        expect(screen.queryByRole('dialog')).toBeNull();
        expect(screen.queryAllByRole('button')).toHaveLength(0);
    });

    it('waits for the roles, then starts with them', async () => {
        await open();
        expect(screen.queryByRole('dialog')).toBeNull();
        await answerLast('answer');
        expect(screen.getByRole('radio', { name: 'Bride' })).toBeTruthy();
    });

    it("stays open, with what was typed, while roles that couldn't be loaded are asked for again", async () => {
        const client = await open();
        await answerLast('fail');
        press('Skip');
        const [name] = screen.getAllByRole<HTMLInputElement>('textbox', { name: 'Name' });
        fireEvent.change(name, { target: { value: 'Maria' } });
        // As a returning connection or the partner's answer does.
        await settle(() => void client.invalidateQueries({ queryKey: ['events', event.id] }));
        expect(asked).toHaveLength(2);
        expect(screen.getAllByRole<HTMLInputElement>('textbox', { name: 'Name' })[0].value).toBe('Maria');
        await answerLast('answer');
        expect(screen.getAllByRole<HTMLInputElement>('textbox', { name: 'Name' })[0].value).toBe('Maria');
        press('Back');
        expect(screen.getByRole('radio', { name: 'Bride' })).toBeTruthy();
    });

    it('shows the roles in place once a new try finds them', async () => {
        await open();
        await answerLast('fail');
        press(en.MemberRoles.loadFailed);
        await screen.findByRole('button', { name: en.MemberRoles.loading });
        await answerLast('answer');
        expect(screen.getByRole('radio', { name: 'Bride' })).toBeTruthy();
    });
});

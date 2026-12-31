import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { GuestVoteCard } from '@/components/feed/sections/GuestVoteCard';
import { ApiError } from '@/lib/api/client';
import { ERROR_CODES } from '@/lib/api/errors';
import type { GuestVoteViewDto } from '@/lib/api/types';
import { INVITATION_LABELS } from '@/lib/invitation/labels';
import en from '@/messages/en.json';

const server = vi.hoisted(() => ({ get: vi.fn(), put: vi.fn() }));
vi.mock('@/lib/api/client', async (importOriginal) => {
    const original = await importOriginal<typeof import('@/lib/api/client')>();
    return { ...original, api: { ...original.api, publicGet: server.get, publicPut: server.put } };
});
vi.mock('@/hooks/useModuleCopy', () => ({ useModuleCopy: () => () => ({ name: 'Boy or Girl?' }) }));

const URL = '/api/public/feed/join/he-or-she';
const STORED = 'storywall.guestVote.e1';
const words = en.HeOrShePage;
const labels = INVITATION_LABELS.en;

const view = (overrides: Partial<GuestVoteViewDto> = {}): GuestVoteViewDto => ({
    status: 'OPEN',
    closesAt: null,
    myGuess: null,
    tally: null,
    ...overrides,
});
const voted = view({ myGuess: 'SHE', tally: { he: 1, she: 3 } });

function open() {
    const client = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } });
    return render(
        <NextIntlClientProvider locale="en" messages={en}>
            <QueryClientProvider client={client}>
                <GuestVoteCard token="join" eventId="e1" eventType="GENDER_REVEAL" />
            </QueryClientProvider>
        </NextIntlClientProvider>,
    );
}

const choice = (name: string) => screen.findByRole('button', { name });
const nameField = () => screen.queryByLabelText<HTMLInputElement>(labels.rsvpName);

async function vote(guess: string, name: string) {
    fireEvent.click(await choice(guess));
    fireEvent.change(nameField()!, { target: { value: name } });
    fireEvent.click(screen.getByRole('button', { name: words.send }));
}

beforeEach(() => {
    server.get.mockResolvedValue(view());
    server.put.mockResolvedValue({ ...voted, voteToken: 'key-1' });
});

afterEach(() => {
    cleanup();
    vi.clearAllMocks();
    window.localStorage.clear();
});

describe('GuestVoteCard', () => {
    it('asks first: no name, no counts and no key sent', async () => {
        open();
        await choice(words.he);
        expect(screen.getByRole('heading', { name: 'Boy or Girl?' })).toBeTruthy();
        expect(nameField()).toBeNull();
        expect(screen.queryByText(/%/)).toBeNull();
        expect(server.get).toHaveBeenCalledWith(URL, { headers: {} });
    });

    it('takes a tap, then the name, then shows the counts', async () => {
        open();
        fireEvent.click(await choice(words.she));
        expect(server.put).not.toHaveBeenCalled();
        expect(screen.getByRole('button', { name: words.she })).toHaveAttribute('aria-pressed', 'true');
        fireEvent.change(nameField()!, { target: { value: '  Maria ' } });
        fireEvent.click(screen.getByRole('button', { name: words.send }));

        expect(await screen.findByText(/75%/)).toBeTruthy();
        expect(server.put).toHaveBeenCalledWith(URL, { name: 'Maria', guess: 'SHE', website: '' }, { headers: {} });
        expect(nameField()).toBeNull();
        expect(screen.getByRole('button', { name: words.she })).toHaveAttribute('aria-pressed', 'true');
    });

    it('keeps only the key in the browser, never the name', async () => {
        open();
        await vote(words.she, 'Maria');
        await screen.findByText(/75%/);
        expect(JSON.stringify({ ...window.localStorage })).toBe(JSON.stringify({ [STORED]: 'key-1' }));
    });

    it('shows the vote again after a reload', async () => {
        window.localStorage.setItem(STORED, 'key-1');
        server.get.mockResolvedValue(voted);
        open();
        expect(await screen.findByText(/75%/)).toBeTruthy();
        expect(server.get).toHaveBeenCalledWith(URL, { headers: { 'X-Vote-Token': 'key-1' } });
    });

    it('changes the vote with the key, and keeps the key', async () => {
        window.localStorage.setItem(STORED, 'key-1');
        server.get.mockResolvedValue(voted);
        server.put.mockResolvedValue(view({ myGuess: 'HE', tally: { he: 2, she: 2 } }));
        open();
        await screen.findByText(/75%/);
        await vote(words.he, 'Maria');
        await waitFor(() => expect(screen.getAllByText(/50%/)).toHaveLength(2));
        expect(server.put).toHaveBeenCalledWith(URL, { name: 'Maria', guess: 'HE', website: '' }, { headers: { 'X-Vote-Token': 'key-1' } });
        expect(window.localStorage.getItem(STORED)).toBe('key-1');
    });

    it('fills in the name typed on this visit when the vote changes', async () => {
        open();
        await vote(words.she, 'Maria');
        await screen.findByText(/75%/);
        fireEvent.click(await choice(words.he));
        expect(nameField()!.value).toBe('Maria');
    });

    it('drops the change on a tap on the vote it already has', async () => {
        server.get.mockResolvedValue(voted);
        open();
        fireEvent.click(await choice(words.he));
        expect(nameField()).toBeTruthy();
        fireEvent.click(await choice(words.she));
        expect(nameField()).toBeNull();
    });

    it('asks for a missing name and sends nothing', async () => {
        open();
        await vote(words.he, '   ');
        expect(await screen.findByText(labels.rsvpNameMissing)).toBeTruthy();
        expect(server.put).not.toHaveBeenCalled();
    });

    it('shows the result once voting is closed, with nothing to tap', async () => {
        server.get.mockResolvedValue({ ...voted, status: 'CLOSED', closesAt: '2026-01-01T00:00:00Z' });
        open();
        expect(await screen.findByText(words.closed)).toBeTruthy();
        expect(screen.getByText(/75%/)).toBeTruthy();
        expect(screen.getByText(words.yourGuess)).toBeTruthy();
        expect(screen.queryByRole('button')).toBeNull();
        expect(screen.queryByRole('timer')).toBeNull();
    });

    it('turns to the result when voting closed before the vote was sent', async () => {
        open();
        await choice(words.he);
        server.get.mockResolvedValue(view({ status: 'CLOSED', tally: { he: 1, she: 3 } }));
        server.put.mockRejectedValue(new ApiError(409, { errorCode: ERROR_CODES.QUIZ_CLOSED }));
        await vote(words.he, 'Maria');
        expect(await screen.findByText(words.closed)).toBeTruthy();
        expect(screen.getByText(/75%/)).toBeTruthy();
    });

    it('reads the result once the closing time passes', async () => {
        server.get.mockResolvedValueOnce(view({ closesAt: new Date(Date.now() + 50).toISOString() }));
        server.get.mockResolvedValue(view({ status: 'CLOSED', tally: { he: 1, she: 3 } }));
        open();
        await choice(words.he);
        expect(await screen.findByText(words.closed, undefined, { timeout: 3000 })).toBeTruthy();
    });

    it('says when there are too many requests, and keeps what was typed', async () => {
        server.put.mockRejectedValue(new ApiError(429, { errorCode: ERROR_CODES.RATE_LIMITED }));
        open();
        await vote(words.he, 'Maria');
        expect((await screen.findByRole('alert')).textContent).toBe(en.ApiErrors.rateLimited);
        expect(nameField()!.value).toBe('Maria');
        expect(window.localStorage.getItem(STORED)).toBeNull();
    });

    it('draws nothing where the server takes no votes from the link', async () => {
        server.get.mockRejectedValue(new ApiError(409, { errorCode: ERROR_CODES.MODULE_NOT_AVAILABLE }));
        const { container } = open();
        await waitFor(() => expect(server.get).toHaveBeenCalled());
        await waitFor(() => expect(container.textContent).toBe(''));
    });
});

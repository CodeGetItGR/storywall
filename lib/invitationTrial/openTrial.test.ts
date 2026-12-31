import { beforeEach, describe, expect, it, vi } from 'vitest';

import { ApiError } from '@/lib/api/client';
import { invitationTrials } from '@/lib/invitationTrial/api';
import { forgetTrialKey, saveTrialKey, trialKey } from '@/lib/invitationTrial/keys';
import { openTrial } from '@/lib/invitationTrial/openTrial';
import type { InvitationTrialDto, InvitationTrialSummaryDto } from '@/lib/invitationTrial/types';

vi.mock('@/lib/invitationTrial/api', () => ({ invitationTrials: { load: vi.fn(), list: vi.fn() } }));

const api = vi.mocked(invitationTrials);
const refused = (status: number) => new ApiError(status, { status });
const trial = (id: string, eventId: string | null = null) => ({ id, eventId, themeSlug: 'olive' }) as InvitationTrialDto;
const summary = (id: string, themeSlug: string) => ({ id, themeSlug }) as InvitationTrialSummaryDto;
const keep = (id: string) => saveTrialKey(id, { token: `key-${id}`, themeSlug: 'olive', expiresAt: '2099-01-01T00:00:00Z' });

beforeEach(() => {
    vi.clearAllMocks();
    window.localStorage.clear();
    ['t-1', 't-2'].forEach(forgetTrialKey);
    api.load.mockImplementation(async (id) => trial(id));
    api.list.mockResolvedValue([]);
});

describe('opening a design', () => {
    it('starts a new one when this browser has none of it', async () => {
        expect(await openTrial({ id: null, design: 'olive', signedIn: false })).toEqual({ kind: 'new', design: 'olive' });
        expect(api.load).not.toHaveBeenCalled();
        expect(api.list).not.toHaveBeenCalled();
    });

    it('goes on with the one of this browser', async () => {
        keep('t-1');
        expect(await openTrial({ id: null, design: 'olive', signedIn: false })).toEqual({ kind: 'stored', dto: trial('t-1') });
    });

    it("looks in the account's list first, then in this browser", async () => {
        keep('t-1');
        api.list.mockResolvedValue([summary('t-9', 'sea'), summary('t-2', 'olive')]);
        expect(await openTrial({ id: null, design: 'olive', signedIn: true })).toEqual({ kind: 'stored', dto: trial('t-2') });
        api.list.mockResolvedValue([]);
        expect(await openTrial({ id: null, design: 'olive', signedIn: true })).toEqual({ kind: 'stored', dto: trial('t-1') });
    });

    it.each([
        ['expired', () => api.load.mockRejectedValue(refused(404))],
        ['an event by now', () => api.load.mockResolvedValue(trial('t-1', 'e-1'))],
    ])('starts anew when the one of this browser is %s, and forgets its key', async (_, answer) => {
        keep('t-1');
        answer();
        expect(await openTrial({ id: null, design: 'olive', signedIn: false })).toEqual({ kind: 'new', design: 'olive' });
        expect(trialKey('t-1')).toBeNull();
    });

    it('fails, and starts nothing, when the server does not answer', async () => {
        keep('t-1');
        api.load.mockRejectedValue(refused(503));
        await expect(openTrial({ id: null, design: 'olive', signedIn: false })).rejects.toThrow();
        expect(trialKey('t-1')).not.toBeNull();
    });

    it('has nothing to open without a design', async () => {
        expect(await openTrial({ id: null, design: null, signedIn: false })).toEqual({ kind: 'missing' });
    });
});

describe('opening an invitation by its address', () => {
    it('opens it', async () => {
        expect(await openTrial({ id: 't-1', design: null, signedIn: false })).toEqual({ kind: 'stored', dto: trial('t-1') });
    });

    it('says the same for an expired one, a lost key, a foreign one and an address that names none', async () => {
        for (const status of [404, 403, 400]) {
            api.load.mockRejectedValue(refused(status));
            expect(await openTrial({ id: 't-1', design: null, signedIn: false })).toEqual({ kind: 'gone' });
        }
    });

    it('names the event it became', async () => {
        api.load.mockResolvedValue(trial('t-1', 'e-1'));
        expect(await openTrial({ id: 't-1', design: null, signedIn: true })).toEqual({ kind: 'published', eventId: 'e-1' });
    });
});

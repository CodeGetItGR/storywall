import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const api = vi.hoisted(() => ({ get: vi.fn(), post: vi.fn(), put: vi.fn(), del: vi.fn(), postForm: vi.fn() }));
vi.mock('@/lib/api/client', () => ({ api }));

import { invitationTrials } from '@/lib/invitationTrial/api';
import { EMPTY_TRIAL_DETAILS } from '@/lib/invitationTrial/details';
import { forgetTrialKey, saveTrialKey } from '@/lib/invitationTrial/keys';

const WITH_KEY = { headers: { 'X-Invitation-Draft-Token': 'tok-1' } };
const WITHOUT_KEY = { headers: {} };
const content = { themeSlug: 'olive', document: { sections: [] }, details: EMPTY_TRIAL_DETAILS };
const answer = { id: 'a' };

beforeEach(() => {
    for (const call of Object.values(api)) call.mockResolvedValue(answer);
    saveTrialKey('a', { token: 'tok-1', themeSlug: 'olive', expiresAt: new Date(Date.now() + 60_000).toISOString() });
});

afterEach(() => {
    vi.clearAllMocks();
    forgetTrialKey('a');
});

describe('invitationTrials', () => {
    it('starts one and lists the account’s own, neither with a key', async () => {
        await expect(invitationTrials.create(content)).resolves.toBe(answer);
        expect(api.post).toHaveBeenCalledWith('/api/invitation-trials', content);
        await invitationTrials.list();
        expect(api.get).toHaveBeenCalledWith('/api/invitation-trials');
    });

    it('sends the key with every call about one', async () => {
        await invitationTrials.load('a');
        expect(api.get).toHaveBeenCalledWith('/api/invitation-trials/a', WITH_KEY);
        await invitationTrials.save('a', { revision: 3, ...content });
        expect(api.put).toHaveBeenCalledWith('/api/invitation-trials/a', { revision: 3, ...content }, WITH_KEY);
        await invitationTrials.claim('a');
        expect(api.post).toHaveBeenCalledWith('/api/invitation-trials/a/claim', undefined, WITH_KEY);
        await invitationTrials.remove('a');
        expect(api.del).toHaveBeenCalledWith('/api/invitation-trials/a', WITH_KEY);
    });

    it('sends none when this browser has none: the account opens it', async () => {
        await invitationTrials.load('b');
        expect(api.get).toHaveBeenCalledWith('/api/invitation-trials/b', WITHOUT_KEY);
    });

    it('uploads a photo with what the visitor accepted, once they were asked', async () => {
        const file = new File(['x'], 'cover.jpg', { type: 'image/jpeg' });
        await invitationTrials.uploadImage('a', { file, purpose: 'COVER', acceptance: { termsVersion: '2026-12-31', guidelinesVersion: '2026-12-30' } });
        const [path, body, options] = api.postForm.mock.calls[0] as [string, FormData, unknown];
        expect(path).toBe('/api/invitation-trials/a/images');
        expect(options).toEqual(WITH_KEY);
        expect((body.get('file') as File).name).toBe('cover.jpg');
        expect(Object.fromEntries([...body].filter(([name]) => name !== 'file'))).toEqual({
            purpose: 'COVER',
            adultConfirmed: 'true',
            acceptedTermsVersion: '2026-12-31',
            acceptedGuidelinesVersion: '2026-12-30',
        });
    });

    it('claims no acceptance nobody gave', async () => {
        await invitationTrials.uploadImage('a', { file: new Blob(['x']), purpose: 'PHOTO' });
        const body = api.postForm.mock.calls[0][1] as FormData;
        expect([...body.keys()]).toEqual(['file', 'purpose']);
    });
});

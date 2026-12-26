// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { RsvpReply } from '@/lib/invitation/rsvp';
import en from '@/messages/en.json';

vi.mock('next/headers', () => ({ headers: async () => new Headers({ 'x-forwarded-for': '203.0.113.7' }) }));
vi.mock('next-intl/server', () => ({
    getTranslations: async () => (key: string) => (en.ApiErrors as Record<string, string>)[key],
}));
const flag = vi.hoisted(() => ({ on: true }));
vi.mock('@/lib/feedEditorRelease', () => ({ showsFeedEditor: () => flag.on }));

import { sendPublicFeedRsvp } from '@/lib/publicFeedRsvp';

const fetchMock = vi.fn();

const reply: RsvpReply = {
    guestName: 'Maria',
    attendanceStatus: 'ATTENDING',
    phone: '',
    email: '',
    adultCount: 1,
    childCount: 0,
    notes: '',
    website: '',
};

beforeEach(() => {
    flag.on = true;
    fetchMock.mockReset();
    vi.stubGlobal('fetch', fetchMock);
});

afterEach(() => {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
});

describe('sendPublicFeedRsvp', () => {
    it("posts the reply to the join link's RSVP route", async () => {
        vi.stubEnv('VERCEL_ENV', 'preview');
        fetchMock.mockResolvedValue(new Response(null, { status: 204 }));

        await expect(sendPublicFeedRsvp('abc_DEF-1', 'en', reply)).resolves.toEqual({ ok: true });

        const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
        expect(url).toMatch(/\/api\/public\/feed\/abc_DEF-1\/rsvp$/);
        expect(init.method).toBe('POST');
    });

    it('sends nothing for a token that is not a join link token', async () => {
        vi.stubEnv('VERCEL_ENV', 'preview');

        await expect(sendPublicFeedRsvp('../admin', 'en', reply)).resolves.toEqual({ ok: false, reload: true });
        expect(fetchMock).not.toHaveBeenCalled();
    });

    it('sends nothing while the customizable feed is off', async () => {
        flag.on = false;

        await expect(sendPublicFeedRsvp('abc', 'en', reply)).resolves.toEqual({ ok: false, reload: true });
        expect(fetchMock).not.toHaveBeenCalled();
    });
});

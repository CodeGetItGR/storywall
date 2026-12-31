import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { api, ApiError } from '@/lib/api/client';
import type { AuthSessionDto } from '@/lib/api/types';
import { clearSession, getAccessToken, setSession, updateSessionProfile } from '@/lib/auth/tokenStore';

describe('api reactive re-authentication', () => {
    beforeEach(() => {
        setSession({ accessToken: 'stale', userId: 'u1' } as AuthSessionDto);
    });

    afterEach(() => {
        vi.unstubAllGlobals();
    });

    function fetchSequence(...responses: Array<Response | Error>) {
        const fetchMock = vi.fn();
        for (const r of responses) {
            if (r instanceof Error) fetchMock.mockRejectedValueOnce(r);
            else fetchMock.mockResolvedValueOnce(r);
        }
        vi.stubGlobal('fetch', fetchMock);
        return fetchMock;
    }

    it('drops the session when /api/auth/session says it is gone', async () => {
        fetchSequence(new Response(null, { status: 401 }), new Response(null, { status: 401 }));
        await expect(api.get('/api/me')).rejects.toMatchObject({ status: 401 });
        expect(getAccessToken()).toBeNull();
    });

    it.each([
        ['503', new Response(null, { status: 503 })],
        ['network', new TypeError('fetch failed')],
    ])('keeps the session when /api/auth/session cannot answer (%s)', async (_label, sessionResponse) => {
        fetchSequence(new Response(null, { status: 401 }), sessionResponse);
        await expect(api.get('/api/me')).rejects.toMatchObject({ status: 401 });
        expect(getAccessToken()).toBe('stale');
    });
});

describe('api proactive refresh', () => {
    afterEach(() => {
        clearSession();
        vi.useRealTimers();
        vi.unstubAllGlobals();
    });

    function stubSessionEndpoint() {
        const fetchMock = vi.fn(async () => new Response(JSON.stringify({ accessToken: 'fresh', userId: 'u1' }), { status: 200 }));
        vi.stubGlobal('fetch', fetchMock);
        return fetchMock;
    }

    it('refreshes a handed-over token a minute before it expires', async () => {
        vi.useFakeTimers();
        const fetchMock = stubSessionEndpoint();
        setSession({ accessToken: 'handed-over', userId: 'u1' } as AuthSessionDto, 5 * 60_000);

        await vi.advanceTimersByTimeAsync(4 * 60_000 - 1);
        expect(fetchMock).not.toHaveBeenCalled();

        await vi.advanceTimersByTimeAsync(1);
        expect(fetchMock).toHaveBeenCalledWith('/api/auth/session');
        expect(getAccessToken()).toBe('fresh');
    });

    it('refreshes straight away when the token has less than a minute left', async () => {
        vi.useFakeTimers();
        const fetchMock = stubSessionEndpoint();
        setSession({ accessToken: 'handed-over', userId: 'u1' } as AuthSessionDto, 0);

        await vi.advanceTimersByTimeAsync(0);
        expect(fetchMock).toHaveBeenCalledOnce();
    });

    it("doesn't push the refresh back when the profile changes", async () => {
        vi.useFakeTimers();
        const fetchMock = stubSessionEndpoint();
        setSession({ accessToken: 'token', userId: 'u1' } as AuthSessionDto);

        await vi.advanceTimersByTimeAsync(10 * 60_000);
        updateSessionProfile({ firstName: 'Host', lastName: null, profilePictureUrl: null });
        await vi.advanceTimersByTimeAsync(4 * 60_000);

        expect(fetchMock).toHaveBeenCalledWith('/api/auth/session');
    });
});

// A Content-Type of application/json isn't CORS-safelisted, so on a GET it cost a preflight
// round trip to Spring for nothing.
describe('api request headers', () => {
    beforeEach(() => {
        clearSession();
    });

    afterEach(() => {
        vi.unstubAllGlobals();
    });

    function stubJsonResponse() {
        const fetchMock = vi.fn(async () => new Response('{}', { status: 200, headers: { 'content-type': 'application/json' } }));
        vi.stubGlobal('fetch', fetchMock);
        return fetchMock;
    }

    function sentContentType(fetchMock: ReturnType<typeof stubJsonResponse>, call = 0): string | undefined {
        const init = fetchMock.mock.calls[call] as unknown as [string, RequestInit];
        return (init[1].headers as Record<string, string>)['Content-Type'];
    }

    it('sends no Content-Type on a request without a body', async () => {
        const fetchMock = stubJsonResponse();

        await api.get('/api/me');
        await api.publicGet('/api/config');
        await api.del('/api/posts/p1');

        expect(sentContentType(fetchMock, 0)).toBeUndefined();
        expect(sentContentType(fetchMock, 1)).toBeUndefined();
        expect(sentContentType(fetchMock, 2)).toBeUndefined();
    });

    it('sends FormData as a PUT with no Content-Type, so the browser sets the boundary', async () => {
        const fetchMock = stubJsonResponse();
        const formData = new FormData();
        formData.append('audio', new Blob(['x']), 'wish.webm');

        await api.putForm('/api/wishbook/w1', formData);

        const [path, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
        expect(path).toContain('/api/wishbook/w1');
        expect(init.method).toBe('PUT');
        expect(init.body).toBe(formData);
        expect(sentContentType(fetchMock, 0)).toBeUndefined();
    });

    it('labels a JSON body as JSON', async () => {
        const fetchMock = stubJsonResponse();

        await api.post('/api/posts', { content: 'hi' });
        await api.publicPost('/api/newsletter', { email: 'a@b.c' });

        expect(sentContentType(fetchMock, 0)).toBe('application/json');
        expect(sentContentType(fetchMock, 1)).toBe('application/json');
    });

    it('puts JSON with the given headers and no Authorization header', async () => {
        const fetchMock = stubJsonResponse();

        await api.publicPut('/api/public/feed/tok/he-or-she', { guess: 'HE' }, { headers: { 'X-Vote-Token': 'key' } });

        const [path, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit & { headers: Record<string, string> }];
        expect(path).toContain('/api/public/feed/tok/he-or-she');
        expect(init.method).toBe('PUT');
        expect(init.body).toBe('{"guess":"HE"}');
        expect(init.headers['X-Vote-Token']).toBe('key');
        expect(init.headers.Authorization).toBeUndefined();
        expect(sentContentType(fetchMock, 0)).toBe('application/json');
    });
});

describe('api.publicPostForm', () => {
    afterEach(() => {
        vi.unstubAllGlobals();
    });

    it('posts FormData with no Authorization header and returns the parsed JSON body', async () => {
        const fetchMock = vi
            .fn()
            .mockResolvedValue(new Response(JSON.stringify({ id: 'media-1' }), { status: 201, headers: { 'content-type': 'application/json' } }));
        vi.stubGlobal('fetch', fetchMock);

        const formData = new FormData();
        formData.append('file', new Blob(['x']), 'x.jpg');

        const result = await api.publicPostForm<{ id: string }>('/api/qr/tok123/media', formData);

        expect(result).toEqual({ id: 'media-1' });
        const [, init] = fetchMock.mock.calls[0];
        expect(init.headers?.Authorization).toBeUndefined();
        expect(init.body).toBe(formData);
    });

    it('throws ApiError with the parsed problem body on failure', async () => {
        const fetchMock = vi.fn().mockResolvedValue(
            new Response(JSON.stringify({ errorCode: 2005, detail: 'not available' }), {
                status: 409,
                headers: { 'content-type': 'application/problem+json' },
            }),
        );
        vi.stubGlobal('fetch', fetchMock);

        await expect(api.publicPostForm('/api/qr/tok123/media', new FormData())).rejects.toBeInstanceOf(ApiError);
    });
});

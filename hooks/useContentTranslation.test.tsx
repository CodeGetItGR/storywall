import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';
import { NextIntlClientProvider } from 'next-intl';
import type { ReactNode } from 'react';
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';

import { storyAppConfig } from '@/.storybook/fixtures';
import { WithAuth } from '@/hooks/testAuthContext';
import { appConfigKeys } from '@/hooks/useAppConfig';
import { useContentTranslation } from '@/hooks/useContentTranslation';
import type { AppConfigResponseDto } from '@/lib/api/types';
import en from '@/messages/en.json';

vi.hoisted(() => {
    process.env.NEXT_PUBLIC_API_BASE_URL = 'http://api.test';
});

const route = vi.hoisted(() => ({ pathname: '/events/e1/feed' }));
vi.mock('next/navigation', () => ({ usePathname: () => route.pathname }));

const API = 'http://api.test';
const GREEK = 'Να ζήσετε! Ευχόμαστε πολλά χρόνια ευτυχίας.';
const server = setupServer();

function config(available: boolean): AppConfigResponseDto {
    return { ...storyAppConfig, contentTranslation: { available, languages: ['en', 'el'] } };
}

function setup({ available = true, text = GREEK }: { available?: boolean; text?: string | null } = {}) {
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    queryClient.setQueryData(appConfigKeys.all, config(available));
    const wrapper = ({ children }: { children: ReactNode }) => (
        <NextIntlClientProvider locale="en" messages={en}>
            <QueryClientProvider client={queryClient}>
                <WithAuth>{children}</WithAuth>
            </QueryClientProvider>
        </NextIntlClientProvider>
    );
    const hook = renderHook(({ value }: { value: string | null }) => useContentTranslation({ kind: 'post', id: 'p1', text: value }), {
        wrapper,
        initialProps: { value: text },
    });
    const other = renderHook(() => useContentTranslation({ kind: 'comment', id: 'c1', text: GREEK }), { wrapper });
    const copy = renderHook(() => useContentTranslation({ kind: 'post', id: 'p1', text }), { wrapper });
    return { hook, other, copy, queryClient };
}

function answer(available: boolean) {
    return HttpResponse.json({ text: 'Congratulations!', sourceLanguage: 'el', targetLanguage: 'en', available });
}

describe('useContentTranslation', () => {
    beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
    afterEach(() => {
        server.resetHandlers();
        route.pathname = '/events/e1/feed';
    });
    afterAll(() => server.close());

    it('offers only other-alphabet text, and nothing in the demo or while off', () => {
        expect(setup().hook.result.current.canTranslate).toBe(true);
        expect(setup({ text: 'Congratulations!' }).hook.result.current.canTranslate).toBe(false);
        expect(setup({ text: null }).hook.result.current.canTranslate).toBe(false);
        expect(setup({ available: false }).hook.result.current.canTranslate).toBe(false);
        route.pathname = '/demo/wedding';
        expect(setup().hook.result.current.canTranslate).toBe(false);
    });

    it('fetches on the first tap and then switches between translation and original', async () => {
        let calls = 0;
        server.use(
            http.get(`${API}/api/posts/p1/translation`, ({ request }) => {
                calls++;
                expect(new URL(request.url).searchParams.get('lang')).toBe('en');
                return answer(true);
            }),
        );
        const { hook } = setup();
        expect(calls).toBe(0);

        act(() => hook.result.current.toggle());
        await waitFor(() => expect(hook.result.current.isShowingTranslation).toBe(true));
        expect(hook.result.current.translatedText).toBe('Congratulations!');

        act(() => hook.result.current.toggle());
        expect(hook.result.current.isShowingTranslation).toBe(false);
        act(() => hook.result.current.toggle());
        expect(hook.result.current.isShowingTranslation).toBe(true);
        expect(calls).toBe(1);
    });

    it('hides every other button when the answer says unavailable, but keeps this one', async () => {
        server.use(http.get(`${API}/api/posts/p1/translation`, () => answer(false)));
        const { hook, other, queryClient } = setup();

        act(() => hook.result.current.toggle());
        await waitFor(() => expect(hook.result.current.isShowingTranslation).toBe(true));

        expect(queryClient.getQueryData<AppConfigResponseDto>(appConfigKeys.all)?.contentTranslation.available).toBe(false);
        await waitFor(() => expect(other.result.current.canTranslate).toBe(false));
        expect(hook.result.current.canTranslate).toBe(true);
    });

    it('shows the unavailable message on a 503 and hides the other buttons', async () => {
        server.use(
            http.get(`${API}/api/posts/p1/translation`, () =>
                HttpResponse.json({ status: 503, title: 'Unavailable', errorCode: 9005 }, { status: 503 }),
            ),
        );
        const { hook, other } = setup();

        act(() => hook.result.current.toggle());
        await waitFor(() => expect(hook.result.current.isUnavailable).toBe(true));
        expect(hook.result.current.error).toBe(false);
        expect(hook.result.current.canTranslate).toBe(true);
        await waitFor(() => expect(other.result.current.canTranslate).toBe(false));
    });

    it('keeps the button after a 429 and tries again on the next tap', async () => {
        let calls = 0;
        server.use(
            http.get(`${API}/api/posts/p1/translation`, () => {
                calls++;
                return calls === 1 ? HttpResponse.json({ status: 429, title: 'Too many' }, { status: 429 }) : answer(true);
            }),
        );
        const { hook, other } = setup();

        act(() => hook.result.current.toggle());
        await waitFor(() => expect(hook.result.current.error).toBe(true));
        expect(hook.result.current.isUnavailable).toBe(false);
        expect(other.result.current.canTranslate).toBe(true);

        act(() => hook.result.current.toggle());
        await waitFor(() => expect(hook.result.current.isShowingTranslation).toBe(true));
        expect(hook.result.current.error).toBe(false);
        expect(calls).toBe(2);
    });

    it('keeps every button after Azure fails (502 / 9006) and tries again on the next tap', async () => {
        let calls = 0;
        server.use(
            http.get(`${API}/api/posts/p1/translation`, () => {
                calls++;
                return calls === 1
                    ? HttpResponse.json({ status: 502, title: 'Translation failed', errorCode: 9006 }, { status: 502 })
                    : answer(true);
            }),
        );
        const { hook, other } = setup();

        act(() => hook.result.current.toggle());
        await waitFor(() => expect(hook.result.current.error).toBe(true));
        expect(hook.result.current.isUnavailable).toBe(false);
        expect(hook.result.current.canTranslate).toBe(true);
        expect(other.result.current.canTranslate).toBe(true);

        act(() => hook.result.current.toggle());
        await waitFor(() => expect(hook.result.current.isShowingTranslation).toBe(true));
        expect(hook.result.current.error).toBe(false);
        expect(calls).toBe(2);
    });

    it('does not translate an edit until the person taps again', async () => {
        const calls: string[] = [];
        server.use(
            http.get(`${API}/api/posts/p1/translation`, () => {
                calls.push('call');
                return answer(true);
            }),
        );
        const { hook } = setup();

        act(() => hook.result.current.toggle());
        await waitFor(() => expect(hook.result.current.isShowingTranslation).toBe(true));
        expect(hook.result.current.displayText).toBe('Congratulations!');
        act(() => hook.result.current.toggle());
        expect(hook.result.current.displayText).toBe(GREEK);

        hook.rerender({ value: `${GREEK} Και πολλά φιλιά.` });
        await new Promise((resolve) => setTimeout(resolve, 50));
        expect(calls).toHaveLength(1);
        expect(hook.result.current.isShowingTranslation).toBe(false);

        act(() => hook.result.current.toggle());
        await waitFor(() => expect(hook.result.current.isShowingTranslation).toBe(true));
        expect(calls).toHaveLength(2);
    });

    it('shows a failure only on the copy that was tapped', async () => {
        server.use(http.get(`${API}/api/posts/p1/translation`, () => HttpResponse.json({ status: 429, title: 'Too many' }, { status: 429 })));
        const { hook, copy } = setup();

        act(() => hook.result.current.toggle());
        await waitFor(() => expect(hook.result.current.error).toBe(true));
        expect(copy.result.current.error).toBe(false);
    });
});

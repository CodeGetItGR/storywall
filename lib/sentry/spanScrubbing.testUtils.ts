import type * as Sentry from '@sentry/nextjs';
import { expect } from 'vitest';

import { sentrySharedOptions } from '@/lib/sentry/options';

// Made up: stands in for a guest, gift, invitation or partner link token.
export const TOKEN = 'made-up-link-token';

type Sdk = Pick<typeof Sentry, 'init' | 'startSpan' | 'flush' | 'createTransport'>;

// Starts the SDK with the options the app really uses, and keeps what it would send.
export function initWithCapture(sdk: Sdk): () => Promise<string> {
    const sent: string[] = [];
    sdk.init({
        ...sentrySharedOptions,
        dsn: 'https://public@example.ingest.sentry.io/1',
        enabled: true,
        tracesSampleRate: 1,
        transport: (options: Parameters<typeof Sentry.createTransport>[0]) =>
            sdk.createTransport(options, async ({ body }) => {
                sent.push(typeof body === 'string' ? body : new TextDecoder().decode(body));
                return { statusCode: 200 };
            }),
    });
    return async () => {
        await sdk.flush(2000);
        return sent.join('\n');
    };
}

export const TOKEN_PATHS: Array<[path: string, scrubbed: string]> = [
    [`/q/${TOKEN}`, '/q/:token'],
    [`/gift/${TOKEN}`, '/gift/:token'],
    [`/invite/${TOKEN}`, '/invite/:token'],
    [`/partners/${TOKEN}`, '/partners/:token'],
    [`/api/qr/${TOKEN}/media`, '/api/qr/:token/media'],
    [`/api/public/feed/${TOKEN}`, '/api/public/feed/:token'],
    [`/api/gift-claims/${TOKEN}/claim`, '/api/gift-claims/:token/claim'],
    [`/api/event-invitations/${TOKEN}/accept`, '/api/event-invitations/:inviteToken/accept'],
    [`/api/partners/${TOKEN}`, '/api/partners/:token'],
];

// One span per path, carrying it everywhere the SDK's own spans do.
export async function expectSpansScrubbed(sdk: Sdk, sentBodies: () => Promise<string>): Promise<void> {
    for (const [path] of TOKEN_PATHS) {
        const url = `https://www.storywall.gr${path}?ref=${TOKEN}#${TOKEN}`;
        sdk.startSpan(
            {
                name: `GET ${path}`,
                op: 'http.server',
                attributes: {
                    url,
                    'url.full': url,
                    'url.path': path,
                    'url.query': `ref=${TOKEN}`,
                    'http.url': url,
                    'http.target': `${path}?ref=${TOKEN}`,
                    'http.query': `?ref=${TOKEN}`,
                    'next.span_name': `fetch GET ${url}`,
                },
            },
            () => sdk.startSpan({ name: `GET ${url}`, op: 'http.client' }, () => undefined),
        );
    }

    const body = await sentBodies();
    expect(body).not.toContain(TOKEN);
    for (const [, scrubbed] of TOKEN_PATHS) {
        expect(body).toContain(`"name":"GET ${scrubbed}"`);
        expect(body).toContain(`"name":"GET https://www.storywall.gr${scrubbed}"`);
    }
}

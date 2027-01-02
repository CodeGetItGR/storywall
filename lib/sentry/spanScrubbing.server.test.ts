// @vitest-environment node
import * as Sentry from '@sentry/nextjs';
import { expect, it } from 'vitest';

import { expectSpansScrubbed, initWithCapture, TOKEN } from '@/lib/sentry/spanScrubbing.testUtils';

const sentBodies = initWithCapture(Sentry);

it('sends no link token in a server span', async () => {
    await expectSpansScrubbed(Sentry, sentBodies);
    // The trace header names the root span too.
    expect(await sentBodies()).toContain('"transaction":"GET /q/:token"');
});

it('sends no link token with a server render error', async () => {
    Sentry.captureRequestError(
        new Error('render failed'),
        { path: `/q/${TOKEN}?ref=1`, method: 'GET', headers: {} },
        { routerKind: 'App Router', routePath: '/q/[token]', routeType: 'render' },
    );

    const body = await sentBodies();
    expect(body).toContain('render failed');
    expect(body).toContain('"request_path":"/q/:token"');
    expect(body).not.toContain(TOKEN);
});

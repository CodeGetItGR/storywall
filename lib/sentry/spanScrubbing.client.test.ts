import { createRequire } from 'node:module';

import type * as Sdk from '@sentry/nextjs';
import { expect, it } from 'vitest';

import { expectSpansScrubbed, initWithCapture, TOKEN } from '@/lib/sentry/spanScrubbing.testUtils';

// The browser build; vitest resolves the bare import to the server one.
const Sentry: typeof Sdk = createRequire(import.meta.url)('../../node_modules/@sentry/nextjs/build/cjs/index.client.js');

it('sends no link token in a browser span', async () => {
    window.history.replaceState(null, '', `/q/${TOKEN}?ref=1`);
    const sentBodies = initWithCapture(Sentry);

    // The page load span that the SDK starts by itself on init.
    const pageLoad = Sentry.getActiveSpan();
    expect(pageLoad).toBeDefined();
    pageLoad?.end();
    const body = await sentBodies();
    expect(body).toContain('"value":"pageload"');
    expect(body).toContain('/q/:token');
    expect(body).not.toContain(TOKEN);

    await expectSpansScrubbed(Sentry, sentBodies);
});

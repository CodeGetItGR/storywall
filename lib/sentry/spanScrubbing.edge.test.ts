// @vitest-environment node
import { createRequire } from 'node:module';

import type * as Sdk from '@sentry/nextjs';
import { it } from 'vitest';

import { expectSpansScrubbed, initWithCapture } from '@/lib/sentry/spanScrubbing.testUtils';

// The edge build; vitest resolves the bare import to the server one.
const Sentry: typeof Sdk = createRequire(import.meta.url)('../../node_modules/@sentry/nextjs/build/cjs/edge/index.js');

it('sends no link token in an edge span', async () => {
    await expectSpansScrubbed(Sentry, initWithCapture(Sentry));
});

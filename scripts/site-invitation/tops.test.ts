// @vitest-environment node
import { readFileSync } from 'node:fs';

import { describe, expect, it } from 'vitest';

import { INVITATION_TOPS, invitationTop } from '../../lib/site/invitationTops';
import { samePicture, sizeOf } from '../site-screens/pictures';
import { cutTop } from './tops';

describe.each(INVITATION_TOPS)('the opening of the %s invitation', (name) => {
    // Fails when a new screen was taken: run `npx jiti scripts/site-invitation/cutTops.ts`.
    it.each(['el', 'en'] as const)('is cut from the captured screen (%s)', async (locale) => {
        const { src, width, height } = invitationTop(name, locale);
        const saved = readFileSync(`public${src}`);
        expect(await sizeOf(saved)).toEqual({ width, height });
        expect(await samePicture(saved, await cutTop(name, locale))).toBe(true);
    });
});

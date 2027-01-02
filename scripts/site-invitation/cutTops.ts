import { writeFileSync } from 'node:fs';

import { INVITATION_TOPS, invitationTop } from '../../lib/site/invitationTops';
import { cutTop } from './tops';

// Run after `npm run site-screens` changed an invitation: `npx jiti scripts/site-invitation/cutTops.ts`.
async function main() {
    for (const name of INVITATION_TOPS) {
        for (const locale of ['el', 'en'] as const) {
            writeFileSync(`public${invitationTop(name, locale).src}`, await cutTop(name, locale));
        }
    }
}

main().catch((error: unknown) => {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
});

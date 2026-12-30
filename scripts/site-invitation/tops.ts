import sharp from 'sharp';

import type { Locale } from '../../i18n/config';
import { type InvitationTop, invitationTop } from '../../lib/site/invitationTops';

// The part of a captured invitation its opening is cut from: as wide as the picture, one phone tall.
const CUT = { left: 0, top: 0, width: 1170, height: 2535 };

// The whole picture is up to thirty times what is seen where the page shows only an invitation's opening.
export function cutTop(name: InvitationTop, locale: Locale): Promise<Buffer> {
    const { width, height } = invitationTop(name, locale);
    return sharp(`public/site/screens/invitation-${name}-${locale}.webp`)
        .extract(CUT)
        .resize(width, height)
        .webp({ quality: 80, effort: 6 })
        .toBuffer();
}

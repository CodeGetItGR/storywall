import type { Locale } from '@/i18n/config';

export const INVITATION_TOPS = ['wedding', 'wedding-dark', 'baptism'] as const;
export type InvitationTop = (typeof INVITATION_TOPS)[number];

// The opening of a captured invitation, cut from its full picture by scripts/site-invitation/cutTops.ts.
export function invitationTop(name: InvitationTop, locale: Locale) {
    return { src: `/site/invitation/top-${name}-${locale}.webp`, width: 780, height: 1690 };
}

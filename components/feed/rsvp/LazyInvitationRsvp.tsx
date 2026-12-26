'use client';

import dynamic from 'next/dynamic';

// Loaded only where an invitation draws RSVP, so the plain feed loads none of the invitation's styles.
export const LazyMemberInvitationRsvp = dynamic(() =>
    import('@/components/feed/rsvp/MemberInvitationRsvp').then((module) => module.MemberInvitationRsvp),
);
export const LazyInvitationRsvpPicture = dynamic(() =>
    import('@/components/feed/rsvp/InvitationRsvpPicture').then((module) => module.InvitationRsvpPicture),
);
export const LazyPublicInvitationRsvp = dynamic(() =>
    import('@/components/feed/rsvp/PublicInvitationRsvp').then((module) => module.PublicInvitationRsvp),
);

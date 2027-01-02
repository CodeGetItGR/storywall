'use server';

import type { DateLanguage } from '@/lib/invitation/dateDisplay';
import { isInvitationSlug } from '@/lib/invitation/inviteHost';
import { postPublicRsvp } from '@/lib/invitation/postPublicRsvp';
import { publicInvitationRsvpEndpoint } from '@/lib/invitation/publishedInvitation';
import type { RsvpOutcome, RsvpReply } from '@/lib/invitation/rsvp';
import { showsSaveMyDate } from '@/lib/saveMyDateRelease';

// A guest's reply from a published invitation (postPublicRsvp). The answer is in the invitation's own language. The
// page binds the link and the language.
export async function sendInvitationRsvp(slug: string, language: DateLanguage, reply: RsvpReply): Promise<RsvpOutcome> {
    if (!showsSaveMyDate() || !isInvitationSlug(slug)) return { ok: false, reload: true };
    return postPublicRsvp(publicInvitationRsvpEndpoint(slug), language, reply);
}

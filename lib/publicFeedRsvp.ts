'use server';

import { endpoints } from '@/lib/api/endpoints';
import { showsFeedEditor } from '@/lib/feedEditorRelease';
import type { DateLanguage } from '@/lib/invitation/dateDisplay';
import { postPublicRsvp } from '@/lib/invitation/postPublicRsvp';
import type { RsvpOutcome, RsvpReply } from '@/lib/invitation/rsvp';

// The join link's tokens: letters, digits, - and _.
const TOKEN = /^[A-Za-z0-9_-]{1,128}$/;

// A guest's reply from the join link's feed, without an account (KAN-246), in the page's language.
export async function sendPublicFeedRsvp(token: string, language: DateLanguage, reply: RsvpReply): Promise<RsvpOutcome> {
    if (!showsFeedEditor() || !TOKEN.test(token)) return { ok: false, reload: true };
    return postPublicRsvp(endpoints.publicFeed.rsvp(token), language, reply);
}

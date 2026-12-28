import { DesignSection } from '@/components/designs/DesignSection';
import type { FeedDrawing } from '@/components/designs/feed/feedDrawing';
import { RsvpLinkPart } from '@/components/designs/parts/RsvpLinkPart';
import { coverValues } from '@/lib/designs/values/cover';

// The first screen: the event's name, when and where, its photo, and the way to the reply when there is one to give.
export function DesignCover({ base, words, app, design: { event }, reply }: FeedDrawing) {
    const { title, schedule, location, coverMedia } = event;
    const values = coverValues({ title, startAt: schedule.startAt, timeZone: schedule.timezone ?? 'UTC', place: location.name }, words, base.lang, base.section);
    const photo = coverMedia?.mediaUrl ? { url: coverMedia.mediaUrl, alt: title } : undefined;
    const leadsToReply = reply && base.pack.sections.rsvp;
    return <DesignSection {...base} values={{ ...values, photo }} parts={{ 'rsvp-link': () => leadsToReply && <RsvpLinkPart label={app.reply} /> }} />;
}

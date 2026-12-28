import { DesignSection } from '@/components/designs/DesignSection';
import type { FeedDrawing } from '@/components/designs/feed/feedDrawing';
import { RsvpLinkPart } from '@/components/designs/parts/RsvpLinkPart';
import { FeedInlineField } from '@/components/feed/edit/FeedInlineField';
import { useFeedEventTitleContext } from '@/hooks/useFeedEventTitleContext';
import { coverValues } from '@/lib/designs/values/cover';

// The first screen: the event's name, when and where, its photo, and the way to the reply when there is one to give. While
// the host edits, the name is typed here and held until Save, as on every other cover (KAN-279).
export function DesignCover({ base, words, app, design: { event }, reply }: FeedDrawing) {
    const { schedule, location, coverMedia } = event;
    const typed = useFeedEventTitleContext();
    const title = typed?.text.value ?? event.title;
    const values = coverValues(
        { title, startAt: schedule.startAt, timeZone: schedule.timezone ?? 'UTC', place: location.name },
        words,
        base.lang,
        base.section,
    );
    const field = typed?.editable && <FeedInlineField text={typed.text} tag="span" singleLine className="inline-block max-w-full" />;
    const texts = field ? { ...values.texts, title: { shown: title, field } } : values.texts;
    const photo = coverMedia?.mediaUrl ? { url: coverMedia.mediaUrl, alt: title } : undefined;
    const leadsToReply = reply && base.pack.sections.rsvp;
    return (
        <DesignSection
            {...base}
            values={{ ...values, texts, photo }}
            parts={{ 'rsvp-link': () => leadsToReply && <RsvpLinkPart label={app.reply} /> }}
        />
    );
}

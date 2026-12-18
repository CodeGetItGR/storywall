'use client';

import { FeedInlineField } from '@/components/feed/edit/FeedInlineField';
import { useFeedEventTitleContext } from '@/hooks/useFeedEventTitleContext';

// The words of the event's title on a cover: typed in place in edit mode (KAN-279), the typed one in its preview,
// plain text everywhere else.
export function FeedCoverTitleText({ title }: { title: string }) {
    const edited = useFeedEventTitleContext();
    if (!edited) return title;
    if (!edited.editable) return edited.text.value;
    return <FeedInlineField text={edited.text} tag="span" singleLine className="inline-block max-w-full" />;
}

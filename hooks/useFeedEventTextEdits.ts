'use client';

import { useCallback, useMemo, useState } from 'react';

import type { FeedInlineText } from '@/components/feed/edit/FeedInlineField';
import { useContentLimits } from '@/hooks/useContentLimits';
import { useUpdateEvent } from '@/hooks/useEvent';
import type { EventDetailResponseDto } from '@/lib/api/types';

// The event's title as the host types it on the feed (KAN-279). Held until Save, like the layout, then sent to the
// event. An empty title is never sent: the title is required.
export type FeedEventTextEdits = ReturnType<typeof useFeedEventTextEdits>;

// label: the Settings page's name for the title, read by screen readers on the feed.
export function useFeedEventTextEdits(event: Pick<EventDetailResponseDto, 'id' | 'title'>, label: string) {
    const limits = useContentLimits();
    const [title, setTitle] = useState(event.title);
    // Saved meanwhile from the cover's Settings row: that saved title replaces the typed one.
    const [saved, setSaved] = useState(event.title);
    if (saved !== event.title) {
        setTitle(event.title);
        setSaved(event.title);
    }
    const { mutateAsync } = useUpdateEvent(event.id);

    const dirty = title.trim() !== '' && title !== event.title;

    const changeTitle = useCallback((value: string) => setTitle(value.slice(0, limits.eventTitleMaxLength)), [limits.eventTitleMaxLength]);
    // Typing ends with an empty title: the saved one comes back.
    const settleTitle = useCallback(() => setTitle((value) => (value.trim() ? value : event.title)), [event.title]);

    const save = useCallback(async () => {
        if (dirty) await mutateAsync({ title });
    }, [dirty, mutateAsync, title]);

    const titleText = useMemo<FeedInlineText>(
        () => ({ value: title, label, maxLength: limits.eventTitleMaxLength, onChange: changeTitle, onDone: settleTitle }),
        [changeTitle, label, limits.eventTitleMaxLength, settleTitle, title],
    );

    return { titleText, dirty, save };
}

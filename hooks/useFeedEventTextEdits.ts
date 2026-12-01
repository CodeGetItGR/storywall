'use client';

import { useCallback, useMemo, useState } from 'react';

import type { FeedInlineText } from '@/components/feed/edit/FeedInlineField';
import { useAppConfig } from '@/hooks/useAppConfig';
import { useContentLimits } from '@/hooks/useContentLimits';
import { useUpdateEvent } from '@/hooks/useEvent';
import type { EventDetailResponseDto } from '@/lib/api/types';
import { changedTextFields } from '@/lib/settingsPreview';

// The event's title and Description as the host types them on the feed (KAN-279). Held until Save, like the layout,
// then sent to the event in one change. An empty title is never sent: the title is required.
export type FeedEventTextEdits = ReturnType<typeof useFeedEventTextEdits>;

// labels: the Settings page's names for the two fields, read by screen readers on the feed.
export function useFeedEventTextEdits(
    event: Pick<EventDetailResponseDto, 'id' | 'title' | 'description'>,
    labels: { title: string; description: string },
) {
    const limits = useContentLimits();
    const { data: appConfig } = useAppConfig();
    const descriptionMax = appConfig?.contentLimits.eventDescriptionMaxLength ?? 2000;
    const savedDescription = event.description ?? '';
    const [title, setTitle] = useState(event.title);
    const [description, setDescription] = useState(savedDescription);
    // Saved meanwhile from the cover's or Description's Settings row: that saved text replaces the typed one.
    const [saved, setSaved] = useState({ title: event.title, description: savedDescription });
    if (saved.title !== event.title || saved.description !== savedDescription) {
        if (saved.title !== event.title) setTitle(event.title);
        if (saved.description !== savedDescription) setDescription(savedDescription);
        setSaved({ title: event.title, description: savedDescription });
    }
    const { mutateAsync } = useUpdateEvent(event.id);

    const patch = useMemo(() => {
        const changed = changedTextFields({ title, description }, { title: event.title, description: savedDescription });
        if (changed.title === '') delete changed.title;
        return changed;
    }, [description, event.title, savedDescription, title]);
    const dirty = Object.keys(patch).length > 0;

    const changeTitle = useCallback((value: string) => setTitle(value.slice(0, limits.eventTitleMaxLength)), [limits.eventTitleMaxLength]);
    const changeDescription = useCallback((value: string) => setDescription(value.slice(0, descriptionMax)), [descriptionMax]);
    // Typing ends with an empty title: the saved one comes back.
    const settleTitle = useCallback(() => setTitle((value) => (value.trim() ? value : event.title)), [event.title]);

    const save = useCallback(async () => {
        if (dirty) await mutateAsync(patch);
    }, [dirty, mutateAsync, patch]);

    const titleText = useMemo<FeedInlineText>(
        () => ({ value: title, label: labels.title, maxLength: limits.eventTitleMaxLength, onChange: changeTitle, onDone: settleTitle }),
        [changeTitle, labels.title, limits.eventTitleMaxLength, settleTitle, title],
    );
    const descriptionText = useMemo<FeedInlineText>(
        () => ({ value: description, label: labels.description, maxLength: descriptionMax, onChange: changeDescription }),
        [changeDescription, description, descriptionMax, labels.description],
    );

    return { titleText, descriptionText, hasSavedDescription: savedDescription.trim() !== '', dirty, save };
}

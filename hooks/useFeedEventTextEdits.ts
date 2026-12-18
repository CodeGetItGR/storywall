'use client';

import { useCallback, useEffect, useMemo, useRef } from 'react';
import { useStore } from 'zustand';

import type { FeedInlineText } from '@/components/feed/edit/FeedInlineField';
import { useContentLimits } from '@/hooks/useContentLimits';
import { useUpdateEvent } from '@/hooks/useEvent';
import type { EventDetailResponseDto } from '@/lib/api/types';
import { feedHeld } from '@/lib/feedEditTheme';
import type { InvitationEditorStore } from '@/lib/invitation/editorStore';

// The event's title as the host types it on the feed (KAN-279). Held in the editor store until Save, so undo and redo
// cover it (KAN-329), then sent to the event. An empty title is never sent: the title is required.
export type FeedEventTextEdits = ReturnType<typeof useFeedEventTextEdits>;

// Typing merges into one undo step while it goes on.
const TITLE_MERGE_KEY = 'eventTitle';

// label: the Settings page's name for the title, read by screen readers on the feed.
export function useFeedEventTextEdits(event: Pick<EventDetailResponseDto, 'id' | 'title'>, label: string, store: InvitationEditorStore) {
    const limits = useContentLimits();
    const typed = useStore(store, (state) => feedHeld(state.held).title);
    const title = typed ?? event.title;
    // Saved meanwhile from the cover's Settings row: that saved title replaces the typed one.
    const saved = useRef(event.title);
    useEffect(() => {
        if (saved.current === event.title) return;
        saved.current = event.title;
        store.getState().syncHeld((held) => {
            delete held.title;
        });
    }, [event.title, store]);
    const { mutateAsync } = useUpdateEvent(event.id);

    const dirty = title.trim() !== '' && title !== event.title;

    const setTitle = useCallback(
        (value: string) =>
            store.getState().editHeld((held) => {
                if (value === event.title) delete held.title;
                else held.title = value;
            }, TITLE_MERGE_KEY),
        [event.title, store],
    );
    const changeTitle = useCallback((value: string) => setTitle(value.slice(0, limits.eventTitleMaxLength)), [limits.eventTitleMaxLength, setTitle]);
    // Typing ends with an empty title: the saved one comes back.
    const settleTitle = useCallback(() => {
        if (!title.trim()) setTitle(event.title);
    }, [event.title, setTitle, title]);

    const save = useCallback(async () => {
        if (dirty) await mutateAsync({ title });
    }, [dirty, mutateAsync, title]);

    const titleText = useMemo<FeedInlineText>(
        () => ({ value: title, label, maxLength: limits.eventTitleMaxLength, onChange: changeTitle, onDone: settleTitle }),
        [changeTitle, label, limits.eventTitleMaxLength, settleTitle, title],
    );

    return { titleText, dirty, save };
}

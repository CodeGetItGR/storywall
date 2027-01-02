'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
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

// Where each title goes as it is typed, and the event has it at once. Then nothing waits for Save.
type TitleAutosave = { send: (title: string) => void };

// label: the Settings page's name for the title, read by screen readers on the feed.
export function useFeedEventTextEdits(
    event: Pick<EventDetailResponseDto, 'id' | 'title'>,
    label: string,
    store: InvitationEditorStore,
    autosave?: TitleAutosave,
) {
    const send = autosave?.send;
    const limits = useContentLimits();
    const typed = useStore(store, (state) => feedHeld(state.held).title);
    // What undo goes back to: the event's title, or the one before any typing when each is sent as it is typed.
    const [untyped, setUntyped] = useState(event.title);
    const start = send ? untyped : event.title;
    const title = typed ?? start;
    const sent = useRef(event.title);
    useEffect(() => {
        if (!send || title === sent.current || (title.trim() === '' && title !== start)) return;
        sent.current = title;
        send(title);
    }, [send, start, title]);
    // Saved meanwhile from the cover's Settings row: that saved title replaces the typed one.
    const saved = useRef(event.title);
    useEffect(() => {
        if (saved.current === event.title) return;
        saved.current = event.title;
        // Typed here, not in the Settings row.
        if (send && event.title === sent.current) return;
        sent.current = event.title;
        setUntyped(event.title);
        store.getState().syncHeld((held) => {
            delete held.title;
        });
    }, [event.title, send, store]);
    const { mutateAsync } = useUpdateEvent(event.id);

    const dirty = title.trim() !== '' && title !== event.title;

    const setTitle = useCallback(
        (value: string) =>
            store.getState().editHeld((held) => {
                if (value === start) delete held.title;
                else held.title = value;
            }, TITLE_MERGE_KEY),
        [start, store],
    );
    const changeTitle = useCallback((value: string) => setTitle(value.slice(0, limits.eventTitleMaxLength)), [limits.eventTitleMaxLength, setTitle]);
    // Typing ends with an empty title: the saved one comes back.
    const settleTitle = useCallback(() => {
        if (!title.trim()) setTitle(start);
    }, [setTitle, start, title]);

    const save = useCallback(async () => {
        if (dirty) await mutateAsync({ title });
    }, [dirty, mutateAsync, title]);

    const titleText = useMemo<FeedInlineText>(
        () => ({ value: title, label, maxLength: limits.eventTitleMaxLength, onChange: changeTitle, onDone: settleTitle }),
        [changeTitle, label, limits.eventTitleMaxLength, settleTitle, title],
    );

    return { titleText, dirty, save };
}

'use client';

import { useCallback, useState } from 'react';

import { useFeedLayout } from '@/hooks/useFeedLayout';
import type { EventDetailResponseDto } from '@/lib/api/types';
import { isEventWritable, isModuleAvailable } from '@/lib/eventLifecycle';
import type { FeedEditScope } from '@/lib/feedEditing';
import { useFeedEditorEnabled } from '@/providers/FeedEditorFlagProvider';

// Whether the feed shows the Edit pencil, and whether edit mode is on. Hosts and co-hosts only, on a writable event
// on a Save my date event, once the saved layout is in and this version can read it. `scope`: what edit mode may change (all of it).
// `unreadable`: a host who could edit but for a saved layout a newer version of the app made.
// `layoutReadable`: the saved layout, or nothing saved, is one this version reads, on any plan and for anyone.
// `settled`: the role and the layout are known, so a request to edit (?edit=blocks) can be answered.
export function useFeedEditMode(
    event: Pick<EventDetailResponseDto, 'id' | 'theme' | 'status' | 'modules' | 'eventType' | 'createdAt'>,
    isHost: boolean,
    isRoleLoading = false,
) {
    const enabled = useFeedEditorEnabled();
    const layout = useFeedLayout(event, { enabled });
    const saveMyDate = isModuleAvailable(event.modules, 'save_my_date');
    // KAN-344: edit mode is the Invitation's; an event without Save my date has nothing to edit on the feed.
    const mayEdit = enabled && isHost && saveMyDate && isEventWritable(event.status) && layout.isLoaded;
    const unreadable = mayEdit && Boolean(layout.unreadable);
    const canEdit = mayEdit && !unreadable;
    const scope: FeedEditScope = 'all';
    const settled = !isRoleLoading && !layout.isLoading;
    const [editing, setEditing] = useState(false);
    // Once editing isn't allowed any more, edit mode ends for good: it can't come back on its own later. A newer layout
    // that comes in meanwhile doesn't end it: the visit has its own copy, and its Save is refused with a way to reload.
    if (editing && !mayEdit) setEditing(false);
    const start = useCallback(() => {
        if (canEdit) setEditing(true);
    }, [canEdit]);
    const finish = useCallback(() => setEditing(false), []);

    return { canEdit, unreadable, layoutReadable: !layout.unreadable, scope, settled, editing: mayEdit && editing, start, finish };
}

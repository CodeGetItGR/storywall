'use client';

import { useCallback, useState } from 'react';

// A Graduation event's empty top starts edit mode on the cover's settings, where the graduates are added (KAN-306).
// Every other start (the Edit pencil, the Overview's link) opens edit mode with nothing open.
export function useFeedEditCoverStart(startEditing: () => void, editing: boolean) {
    const [startOnCover, setStartOnCover] = useState(false);
    // Edit mode ended: the next start is a plain one again.
    if (startOnCover && !editing) setStartOnCover(false);

    const startCoverEditing = useCallback(() => {
        setStartOnCover(true);
        startEditing();
    }, [startEditing]);

    return { startOnCover, startCoverEditing };
}

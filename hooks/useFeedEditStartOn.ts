'use client';

import { useCallback, useState } from 'react';

// Where edit mode opens: on the cover's settings, where a Graduation event's graduates are added (KAN-306), or on the
// Theme sheet, when the wizard's theme couldn't be applied (KAN-345).
export type FeedEditStart = 'cover' | 'theme';

// Every other start (the Edit pencil, the Overview's link) opens edit mode with nothing open.
export function useFeedEditStartOn(startEditing: () => void, editing: boolean) {
    const [startOn, setStartOn] = useState<FeedEditStart | null>(null);
    // Edit mode ended: the next start is a plain one again.
    if (startOn && !editing) setStartOn(null);

    const startEditingOn = useCallback(
        (place: FeedEditStart) => {
            setStartOn(place);
            startEditing();
        },
        [startEditing],
    );

    return { startOn, startEditingOn };
}

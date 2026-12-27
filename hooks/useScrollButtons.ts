import { useCallback, useLayoutEffect, useRef, useState } from 'react';

import { rowNear, scrollByOne, type ScrollEnds, watchEnds } from '@/lib/designs/runtime/scroll';

function pull(place: HTMLElement | null, by: 1 | -1) {
    const row = place && rowNear(place);
    // The page's own switch for movement, which a part isn't told about.
    if (row) scrollByOne(row, by, row.closest('.dz_still') !== null);
}

// The row that goes sideways in the section the buttons stand in. ends: null until it has been measured.
export function useScrollButtons<T extends HTMLElement>() {
    const place = useRef<T>(null);
    const [ends, setEnds] = useState<ScrollEnds | null>(null);

    useLayoutEffect(() => {
        const section = place.current?.closest<HTMLElement>('[data-dz-section]');
        if (!section) return;
        return watchEnds(section, (now) => setEnds((was) => (was?.before === now.before && was.after === now.after ? was : now)));
    }, []);

    const goBack = useCallback(() => pull(place.current, -1), []);
    const goOn = useCallback(() => pull(place.current, 1), []);

    return { place, ends, goBack, goOn };
}

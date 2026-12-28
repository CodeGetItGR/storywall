import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';

import { newInView, placeOf, rowNear, scrollByOne, type ScrollEnds, watchEnds } from '@/lib/designs/runtime/scroll';
import { wordsOf } from '@/lib/designs/runtime/words';

// In milliseconds: how long a screen reader has to start saying what came into view.
const SAID = 7_000;

// Returns what came into view.
function pull(place: HTMLElement | null, by: 1 | -1): string {
    const row = place && rowNear(place);
    if (!row) return '';
    const was = placeOf(row);
    // The page's own switch for movement, which a part isn't told about.
    scrollByOne(row, by, row.closest('.dz_still') !== null);
    return newInView(row, was).map(wordsOf).join(', ');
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

    const [toSay, setToSay] = useState('');
    const goBack = useCallback(() => setToSay(pull(place.current, -1)), []);
    const goOn = useCallback(() => setToSay(pull(place.current, 1)), []);
    // The row has the same words, and a guest who reads through the page would come to them twice.
    useEffect(() => {
        if (!toSay) return;
        const timer = setTimeout(setToSay, SAID, '');
        return () => clearTimeout(timer);
    }, [toSay]);

    return { place, ends, toSay, goBack, goOn };
}

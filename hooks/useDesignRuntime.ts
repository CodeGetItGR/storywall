import { type MouseEvent, type RefObject, useCallback, useLayoutEffect, useState } from 'react';

import { useIsHydrated } from '@/hooks/useIsHydrated';
import { fitTexts } from '@/lib/designs/runtime/fit';
import { play } from '@/lib/designs/runtime/play';
import { watchDesign } from '@/lib/designs/runtime/watch';

type DesignRuntimeOptions = {
    root: RefObject<HTMLElement | null>;
    // Movement is off: the visitor asked for less of it, or a story is being pictured.
    still: boolean;
    // The host is editing: everything shows at once and nothing starts by itself. A tapped figure still plays.
    editing: boolean;
};

const WATCHED = '[data-appear], [data-on-seen], [data-dz-section]';
const holdsWatched = (node: Node) => node instanceof Element && (node.matches(WATCHED) || node.querySelector(WATCHED) !== null);

// A design's own interactions. One listener on the outer element is enough for every figure in it.
export function useDesignRuntime({ root, still, editing }: DesignRuntimeOptions) {
    // A long name fits also with movement off, and while it is typed.
    useLayoutEffect(() => (root.current ? fitTexts(root.current) : undefined), [root]);

    // Only a page from the server is drawn before it is hydrated.
    const isHydrated = useIsHydrated();
    const [isServerDrawn] = useState(!isHydrated);
    useLayoutEffect(() => {
        const element = root.current;
        if (!element || still) return;
        let stop = watchDesign(element, { isEditing: editing, isShown: isServerDrawn });
        // What comes while the page is open (a person added, another design) is watched too, or it would never appear.
        const changes = new MutationObserver((all) => {
            if (!all.some(({ addedNodes }) => [...addedNodes].some(holdsWatched))) return;
            stop();
            stop = watchDesign(element, { isEditing: editing });
        });
        changes.observe(element, { childList: true, subtree: true });
        return () => {
            changes.disconnect();
            stop();
        };
    }, [root, still, editing, isServerDrawn]);

    const onClick = useCallback(
        (event: MouseEvent<HTMLElement>) => {
            const figure = (event.target as Element).closest<HTMLElement>('[data-on-tap]');
            // Not while a text in it is typed: moving the caret is a click, and in a <button> so is a space.
            if (!figure || still || figure.querySelector('.smd-text-active')) return;
            void play(figure, figure.dataset.onTap ?? '');
        },
        [still],
    );
    return { onClick };
}

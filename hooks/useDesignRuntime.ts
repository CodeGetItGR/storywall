import { type FocusEvent, type KeyboardEvent, type MouseEvent, type RefObject, useCallback, useLayoutEffect, useState } from 'react';

import { useIsHydrated } from '@/hooks/useIsHydrated';
import { arrive } from '@/lib/designs/runtime/arrive';
import { readyBoxes, toggleBox } from '@/lib/designs/runtime/box';
import { fitTexts } from '@/lib/designs/runtime/fit';
import { play } from '@/lib/designs/runtime/play';
import { scrollByKey, showInRow } from '@/lib/designs/runtime/scroll';
import { watchDesign } from '@/lib/designs/runtime/watch';

type DesignRuntimeOptions = {
    root: RefObject<HTMLElement | null>;
    // Movement is off: the visitor asked for less of it, or a story is being pictured.
    still: boolean;
    // The host is editing: everything shows at once and nothing starts by itself. A tapped figure still plays.
    editing: boolean;
    // The guest hasn't opened the invitation yet, so nothing appears and nothing starts.
    waiting: boolean;
};

const WATCHED = '[data-appear], [data-on-seen], [data-dz-section], .dz_box, .dz_box-inside';
// Where the arrow keys move the caret, or choose.
const TYPED_IN = 'input, textarea, select, [contenteditable]';
const holdsWatched = (node: Node) => node instanceof Element && (node.matches(WATCHED) || node.querySelector(WATCHED) !== null);
// The first one comes with its list around it.
const newIn = (node: Node) =>
    node instanceof HTMLElement ? [node, ...node.querySelectorAll<HTMLElement>('[data-new]')].filter(({ dataset }) => dataset.new !== undefined) : [];

// A design's own interactions. One listener on the outer element is enough for every figure in it.
export function useDesignRuntime({ root, still, editing, waiting }: DesignRuntimeOptions) {
    // A long name fits also with movement off, and while it is typed.
    useLayoutEffect(() => (root.current ? fitTexts(root.current) : undefined), [root]);

    // Only a page from the server is drawn before it is hydrated. Behind a curtain nobody has seen it, and it comes in.
    const isHydrated = useIsHydrated();
    const [isShown] = useState(!isHydrated && !waiting);
    useLayoutEffect(() => {
        const element = root.current;
        if (!element) return;
        const start = (options: { isShown: boolean }) => {
            const closeBoxes = readyBoxes(element, editing);
            const stopWatching = watchDesign(element, { isEditing: editing, isStill: still, isWaiting: waiting, ...options });
            return () => {
                stopWatching();
                closeBoxes();
            };
        };
        let stop = start({ isShown });
        // What comes while the page is open (a person added, another design) is watched too, or it would never appear.
        const changes = new MutationObserver((all) => {
            const added = all.flatMap(({ addedNodes }) => [...addedNodes]);
            // Before the watching starts anew: what is on its way doesn't wait to be seen.
            for (const one of added.flatMap(newIn)) void arrive(one, still || editing);
            if (!added.some(holdsWatched)) return;
            stop();
            stop = start({ isShown: false });
        });
        changes.observe(element, { childList: true, subtree: true });
        return () => {
            changes.disconnect();
            stop();
        };
    }, [root, still, editing, waiting, isShown]);

    const onClick = useCallback(
        (event: MouseEvent<HTMLElement>) => {
            const target = event.target as Element;
            const box = target.closest<HTMLElement>('.dz_box');
            // While the host edits every one is open.
            if (box && !editing) toggleBox(box, still);
            const figure = target.closest<HTMLElement>('[data-on-tap]');
            // Not while a text in it is typed: moving the caret is a click, and in a <button> so is a space.
            if (!figure || still || figure.querySelector('.smd-text-active')) return;
            void play(figure, figure.dataset.onTap ?? '');
        },
        [still, editing],
    );

    // The arrow keys, Home and End in a row that goes sideways. With another key held they are the browser's.
    const onKeyDown = useCallback(
        (event: KeyboardEvent<HTMLElement>) => {
            const target = event.target as Element;
            const row = target.closest<HTMLElement>('.dz_scroll');
            if (!row || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey || target.closest(TYPED_IN)) return;
            if (scrollByKey(row, event.key, still)) event.preventDefault();
        },
        [still],
    );

    // What the keyboard reaches in such a row. A finger or a mouse is already on what it touches, and the row stays put.
    const onFocus = useCallback(
        ({ target }: FocusEvent<HTMLElement>) => {
            const row = target.closest<HTMLElement>('.dz_scroll');
            if (!row || row === target || !target.matches(':focus-visible')) return;
            // A frame later: the browser scrolls to it after telling us, and in Safari that would be the last word.
            requestAnimationFrame(() => showInRow(target, row, still));
        },
        [still],
    );
    return { onClick, onKeyDown, onFocus };
}

import { type MouseEvent, type RefObject, useCallback, useLayoutEffect } from 'react';

import { play } from '@/lib/designs/runtime/play';
import { watchDesign } from '@/lib/designs/runtime/watch';

type DesignRuntimeOptions = {
    root: RefObject<HTMLElement | null>;
    // Movement is off: the visitor asked for less of it, or a story is being pictured.
    still: boolean;
    // The host is editing: everything shows at once and nothing starts by itself. A tapped figure still plays.
    editing: boolean;
    // Changes when other elements are on the page, so they are watched too.
    contents: string;
};

// A design's own interactions. One listener on the outer element is enough for every figure in it.
export function useDesignRuntime({ root, still, editing, contents }: DesignRuntimeOptions) {
    useLayoutEffect(() => {
        const element = root.current;
        return element && !still && !editing ? watchDesign(element) : undefined;
    }, [root, still, editing, contents]);

    const onClick = useCallback(
        (event: MouseEvent<HTMLElement>) => {
            const figure = (event.target as Element).closest<HTMLElement>('[data-on-tap]');
            if (figure && !still) void play(figure, figure.dataset.onTap ?? '');
        },
        [still],
    );
    return { onClick };
}

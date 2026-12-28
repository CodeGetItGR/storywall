import { type AnimationEvent, type FocusEvent, type MouseEvent, useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';

import type { DesignGame } from '@/hooks/useDesignGame';
import type { DesignNode } from '@/lib/designs/format';
import { ends } from '@/lib/designs/runtime/play';
import { throwStars } from '@/lib/designs/runtime/stars';

type GameAreaOptions = {
    game: DesignGame | undefined;
    // The balloons' looks and each picture's address, to fetch them once the section is near.
    looks: readonly DesignNode[];
    urls: Readonly<Record<string, string>>;
    isNear: boolean;
    // What became of the last game
    result: string;
};

// In milliseconds: how long a screen reader has to start saying the result.
const SAID = 7_000;

const picturesIn = ({ picture, children = [] }: DesignNode): string[] => [...(picture ? [picture] : []), ...children.flatMap(picturesIn)];
const balloonAt = (target: EventTarget) => (target as Element).closest<HTMLElement>('[data-flying]');
const keyOf = (balloon: HTMLElement) => Number(balloon.dataset.flying);
function burst(element: HTMLElement, stars: Parameters<typeof throwStars>[1]) {
    // The page's own switch for movement (DesignRoot)
    if (element.dataset.burst === 'stars' && !element.closest('.dz_still')) throwStars(element, stars);
}

// What happens on the play area of a game. One listener is enough for all its balloons.
export function useGameArea({ game, looks, urls, isNear, result }: GameAreaOptions) {
    const area = useRef<HTMLElement>(null);
    const { state, pop, leave, stop } = game ?? {};

    // Without this the first balloons of a slow phone would fly without a picture.
    useEffect(() => {
        if (isNear) for (const id of looks.flatMap(picturesIn)) if (urls[id]) new Image().src = urls[id];
    }, [isNear, looks, urls]);

    const hit = useCallback(
        ({ target, clientX: x, clientY: y }: MouseEvent<HTMLElement>) => {
            const balloon = balloonAt(target);
            if (!balloon) return;
            // The keyboard's click comes from no place on the screen.
            burst(balloon, { count: 9, at: x || y ? { x, y } : undefined });
            pop?.(keyOf(balloon));
        },
        [pop],
    );
    // A finger counts as it goes down: by the time it lifts, the balloon is somewhere else, and the click that follows is
    // for whatever is there now. The keyboard, and some screen readers, only send a click.
    const isPressed = useRef(false);
    const onPointerDown = useCallback(
        (event: MouseEvent<HTMLElement>) => {
            isPressed.current = true;
            hit(event);
        },
        [hit],
    );
    const onClick = useCallback(
        (event: MouseEvent<HTMLElement>) => {
            const isByKey = event.detail === 0;
            if (isByKey || !isPressed.current) hit(event);
            if (!isByKey) isPressed.current = false;
        },
        [hit],
    );

    const onAnimationEnd = useCallback(
        ({ target }: AnimationEvent<HTMLElement>) => {
            const balloon = balloonAt(target);
            const movements = balloon?.getAnimations?.({ subtree: true }) ?? [];
            if (balloon && !movements.some((one) => one.playState === 'running' && ends(one))) leave?.(keyOf(balloon));
        },
        [leave],
    );

    // A balloon that goes takes the keyboard's focus with it, and Safari would go on from the top of the page.
    const held = useRef<Element | null>(null);
    const onFocus = useCallback(({ target }: FocusEvent<HTMLElement>) => void (held.current = target), []);
    const onBlur = useCallback(() => void (held.current = null), []);
    useLayoutEffect(() => {
        if (!held.current || held.current.isConnected) return;
        area.current?.focus({ preventScroll: true });
    });

    useLayoutEffect(() => {
        if (state === 'over' && area.current) burst(area.current, { count: 30 });
    }, [state]);

    // The design shows the same words, and a guest who reads through the page would come to them twice.
    const [isSaid, setIsSaid] = useState(false);
    useEffect(() => {
        if (!result) return;
        const timer = setTimeout(setIsSaid, SAID, true);
        return () => {
            clearTimeout(timer);
            setIsSaid(false);
        };
    }, [result]);

    useEffect(() => {
        const section = area.current?.closest('[data-dz-section]');
        if (state !== 'playing' || !section) return;
        // A screen reader presses its button while the page is still on its way there.
        let hasArrived = false;
        const observer = new IntersectionObserver((entries) => {
            if (entries.at(-1)?.isIntersecting) hasArrived = true;
            else if (hasArrived) stop?.();
        });
        observer.observe(section);
        return () => observer.disconnect();
    }, [state, stop]);

    return { area, toSay: isSaid ? '' : result, onPointerDown, onClick, onAnimationEnd, onFocus, onBlur };
}

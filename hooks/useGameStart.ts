import { useEffect, useLayoutEffect, useRef } from 'react';

const areaBy = (button: HTMLElement | null) => button?.closest('[data-dz-section]')?.querySelector<HTMLElement>('.dz_game');

// The button isn't there while a game runs. So the keyboard's focus goes from it to the play area, and back at the end.
export function useGameStart() {
    const button = useRef<HTMLButtonElement>(null);

    useLayoutEffect(() => {
        const leaving = button.current;
        return () => {
            if (leaving && document.activeElement === leaving) areaBy(leaving)?.focus({ preventScroll: true });
        };
    }, []);

    // After the play area has taken it from the last balloon (useGameArea)
    useEffect(() => {
        if (areaBy(button.current)?.contains(document.activeElement)) button.current?.focus({ preventScroll: true });
    }, []);

    return button;
}

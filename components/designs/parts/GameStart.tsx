'use client';

import { useGameStart } from '@/hooks/useGameStart';

type GameStartProps = {
    label: string;
    // It doesn't answer yet
    isOff: boolean;
    onStart: () => void;
};

// Starts a game, or another one. Whoever draws it leaves it out while one runs.
export function GameStart({ label, isOff, onStart }: GameStartProps) {
    const button = useGameStart();
    return (
        <button ref={button} type="button" aria-disabled={isOff} data-part="button" className="dz_button" onClick={onStart}>
            {label}
        </button>
    );
}

'use client';

import { useGameStart } from '@/hooks/useGameStart';

type GameStartProps = {
    label: string;
    onStart: () => void;
};

// Starts a game, or another one. Whoever draws it leaves it out while one runs.
export function GameStart({ label, onStart }: GameStartProps) {
    const button = useGameStart();
    return (
        <button ref={button} type="button" data-part="button" className="dz_button" onClick={onStart}>
            {label}
        </button>
    );
}

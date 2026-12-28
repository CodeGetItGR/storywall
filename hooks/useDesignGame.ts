import { useCallback, useEffect, useRef, useState } from 'react';

import { readBest, saveBest } from '@/lib/designs/bestScore';

// One balloon. x and y: its place, from left to right and from the top down, 0 to 1. time: how long it is there, in ms.
export type Flying = { key: number; look: number; x: number; y: number; time: number };

export type DesignGame = {
    state: 'ready' | 'playing' | 'over';
    score: number;
    // Left of the game
    seconds: number;
    best: number;
    // The last game beat the best one before it.
    isRecord: boolean;
    flying: readonly Flying[];
    // The game has only just ended, and start does nothing yet.
    isResting: boolean;
    start: () => void;
    pop: (key: number) => void;
    leave: (key: number) => void;
    // Ends it without a result: nobody sees it any more.
    stop: () => void;
};

type DesignGameOptions = {
    // How long a game lasts, and how many looks its balloons have.
    seconds: number;
    looks: number;
    // Movement is off: a balloon stands in its place, and goes after a while.
    still: boolean;
    eventId: string;
};

const MOST = 12;
// All in milliseconds, as in the designer's own game.
const GAP = [330, 560] as const;
const TIME = [2600, 4300] as const;
// How much sooner the last ones are up than the first
const FASTER = 900;
const STANDS = 2000;
// The button comes back where a finger is still tapping. It is off for so long.
const REST = 600;

const between = (from: number, to: number) => from + Math.random() * (to - from);

// until: when it goes by itself. One that rises goes when its movement ends (leave), and this is for a design without one.
type Balloon = Flying & { until: number };
type Round = Pick<DesignGame, 'state' | 'score' | 'best' | 'isRecord' | 'isResting'> & { left: number; flying: readonly Balloon[] };

const READY: Round = { state: 'ready', score: 0, best: 0, isRecord: false, left: 0, flying: [], isResting: false };

// The game of a design: balloons come for some seconds, and the guest taps as many as possible.
export function useDesignGame({ seconds, looks, still, eventId }: DesignGameOptions): DesignGame {
    const [round, setRound] = useState(READY);
    // What is true this moment, also between two drawings: two fingers can be on one balloon.
    const now = useRef(round);
    const times = useRef({ started: 0, born: 0, keys: 0 });

    const change = useCallback((next: Partial<Round>) => {
        now.current = { ...now.current, ...next };
        setRound(now.current);
    }, []);

    const start = useCallback(() => {
        if (now.current.state === 'playing' || now.current.isResting) return;
        Object.assign(times.current, { started: performance.now(), born: -Infinity });
        change({ state: 'playing', score: 0, isRecord: false, left: seconds, flying: [] });
    }, [change, seconds]);

    const stop = useCallback(() => {
        if (now.current.state === 'playing') change({ state: 'ready', score: 0, flying: [] });
    }, [change]);

    // Takes a balloon away, and says whether it was still there.
    const take = useCallback(
        (key: number, points: number) => {
            const { state, score, flying } = now.current;
            if (state !== 'playing' || !flying.some((one) => one.key === key)) return;
            change({ score: score + points, flying: flying.filter((one) => one.key !== key) });
        },
        [change],
    );
    const pop = useCallback((key: number) => take(key, 1), [take]);
    const leave = useCallback((key: number) => take(key, 0), [take]);

    const isPlaying = round.state === 'playing';
    useEffect(() => {
        if (!isPlaying) return;
        const balloon = (time: number): Balloon => {
            const faster = (FASTER * (time - times.current.started)) / (seconds * 1000);
            const stays = still ? STANDS : Math.round(between(...TIME) - faster);
            return {
                key: (times.current.keys += 1),
                look: Math.floor(Math.random() * looks),
                x: Math.random(),
                y: still ? Math.random() : 1,
                time: stays,
                until: time + (still ? stays : stays * 2),
            };
        };
        const end = () => {
            const { score, best } = now.current;
            const before = Math.max(best, readBest(eventId));
            const isRecord = score > before;
            if (isRecord) saveBest(eventId, score);
            change({ state: 'over', left: 0, best: Math.max(before, score), isRecord, flying: [], isResting: true });
        };
        let frame = requestAnimationFrame(function next() {
            // Stopped, and not drawn since.
            if (now.current.state !== 'playing') return;
            const time = performance.now();
            const left = Math.ceil(seconds - (time - times.current.started) / 1000);
            if (left <= 0) return end();
            const { flying: before, left: leftBefore } = now.current;
            let flying = before.filter(({ until }) => until > time);
            const isFull = flying.length >= MOST;
            // Asked at every frame, as the designer's does: that makes 400 ms the usual one.
            if (!isFull && looks > 0 && time - times.current.born > between(...GAP)) {
                times.current.born = time;
                flying = [...flying, balloon(time)];
            }
            if (left !== leftBefore || flying.length !== before.length || flying.at(-1) !== before.at(-1)) change({ left, flying });
            frame = requestAnimationFrame(next);
        });
        const onHide = () => document.hidden && stop();
        document.addEventListener('visibilitychange', onHide);
        return () => {
            cancelAnimationFrame(frame);
            document.removeEventListener('visibilitychange', onHide);
        };
    }, [isPlaying, seconds, looks, still, eventId, change, stop]);

    const { state, score, best, isRecord, flying, left, isResting } = round;
    useEffect(() => {
        if (!isResting) return;
        const timer = setTimeout(change, REST, { isResting: false });
        return () => clearTimeout(timer);
    }, [isResting, change]);

    return { state, score, best, isRecord, flying, isResting, seconds: state === 'ready' ? seconds : left, start, pop, leave, stop };
}

'use client';

import { type ComponentProps, createContext, useContext } from 'react';

import { FeedLoop, FeedScene } from '@/components/site/socialFeed/FeedMotion';
import type { FeedPlay } from '@/lib/site/motion/socialFeed';
import { cn } from '@/lib/utils';

type Turn = { isPicked: boolean; isPlaying: boolean; leaving: number | null; shown: number };

const TurnContext = createContext<Turn>({ isPicked: false, isPlaying: false, leaving: null, shown: 0 });
export const EventTurnProvider = TurnContext.Provider;

// How a part changes with the event: it fades, its words come up a little, or the whole screen slides in.
const CHANGES = {
    fade: 'opacity-(--on) transition-[opacity,visibility] duration-450 ease-linear',
    words: 'translate-y-[calc((1_-_var(--on))*10px)] opacity-(--on) [transition:opacity_.35s_ease-out_calc(var(--on)*.2s),visibility_.35s_ease-out_calc(var(--on)*.2s),translate_.45s_ease-out_calc(var(--on)*.2s)]',
    slide: 'translate-x-[calc((1_-_var(--on))*var(--from))] transition-[translate] duration-600 ease-[cubic-bezier(.4,0,.2,1)] [--from:100%] group-data-picked/ev:opacity-(--on) group-data-picked/ev:transition-opacity! group-data-picked/ev:[--from:0%] data-leaving:[--from:-100%] data-leaving:[--show:visible]',
} as const;

type EventPartProps = ComponentProps<typeof FeedScene> & {
    change: keyof typeof CHANGES;
    // The event's class that switches it on.
    chosen: string;
    index: number;
};

// One event's version of a part of the card. All of them are in the page; the chosen one shows, and only that one moves.
export function EventPart({ change, chosen, className, index, ...props }: EventPartProps) {
    const { leaving, shown } = useContext(TurnContext);
    const isLeaving = leaving === index;

    return (
        <FeedScene
            {...props}
            className={cn('[visibility:var(--show)] [--on:0] [--show:hidden] motion-reduce:transition-none!', CHANGES[change], chosen, className)}
            data-leaving={isLeaving || undefined}
            isActive={shown === index || isLeaving}
            phoneRate={1.3}
            rate={1.15}
        />
    );
}

// A piece that moves in one way while the events take turns, and in another once the visitor has picked one.
export function EventLoop({ picked, play, ...props }: ComponentProps<typeof FeedLoop> & { picked: FeedPlay }) {
    const { isPicked } = useContext(TurnContext);
    return <FeedLoop {...props} play={isPicked ? picked : play} />;
}

// The two halves of a ring, as [the side it is seen on, its line].
const HALVES = [
    { play: 'RING_RIGHT', seen: 'left-1/2 right-0', whole: 'right-0', d: 'M50 3a47 47 0 0 1 0 94' },
    { play: 'RING_LEFT', seen: 'left-0 right-1/2', whole: 'left-0', d: 'M50 97a47 47 0 0 1 0-94' },
] as const;

// Fills while its event shows, and stays full once it is picked.
export function EventRing({ index }: { index: number }) {
    const { isPlaying, shown } = useContext(TurnContext);

    return (
        <FeedScene
            aria-hidden="true"
            className="absolute inset-0 opacity-(--on) transition-opacity duration-300"
            isActive={isPlaying && shown === index}
            phoneRate={1.3}
            rate={1.15}
        >
            {HALVES.map(({ d, play, seen, whole }) => (
                <span className={cn('absolute inset-y-0 overflow-hidden', seen)} key={play}>
                    <FeedLoop as="span" className={cn('absolute inset-y-0 w-[200%]', whole)} play={play}>
                        <svg className="size-full" fill="none" stroke="#f27a63" strokeWidth="5.5" viewBox="0 0 100 100">
                            <path d={d} />
                        </svg>
                    </FeedLoop>
                </span>
            ))}
        </FeedScene>
    );
}

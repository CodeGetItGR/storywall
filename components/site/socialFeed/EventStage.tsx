'use client';

import type { ReactNode } from 'react';

import { SITE_SERIF } from '@/components/site/shared/siteStyles';
import { EventRing, EventTurnProvider } from '@/components/site/socialFeed/EventTurn';
import { FeedLoop, FeedScene } from '@/components/site/socialFeed/FeedMotion';
import { useEventStage } from '@/hooks/useEventStage';
import { cn } from '@/lib/utils';

type EventTab = { chosen: string; key: string; label: string; picture: ReactNode };

type EventStageProps = {
    // The card's parts, every event's version of each.
    children: ReactNode;
    label: string;
    tabs: EventTab[];
};

// A round button for every event, and the card that changes with them. The server draws everything inside.
export function EventStage({ children, label, tabs }: EventStageProps) {
    const { cardRef, isPicked, ref, turn, ...handlers } = useEventStage(tabs.length);

    return (
        <EventTurnProvider value={turn}>
            <div className="group/ev mx-3 my-0 min-[901px]:m-0" data-picked={isPicked || undefined} ref={ref}>
                {/* Events */}
                <div
                    aria-label={label}
                    className="mx-0 mt-0 mb-6.5 flex justify-between gap-0 min-[901px]:mx-0 min-[901px]:mt-0 min-[901px]:mb-14.5 min-[901px]:justify-center min-[901px]:gap-11.5 min-[901px]:max-[1081px]:gap-9.5"
                    role="radiogroup"
                >
                    {tabs.map(({ chosen, key, label: name, picture }, index) => (
                        <label
                            className={cn(
                                SITE_SERIF,
                                'relative flex w-[19.5%] cursor-pointer flex-col items-center gap-2.5 text-center text-[15px] leading-[1.15] font-normal [--on:0] min-[901px]:w-24.5 min-[901px]:gap-3.75 min-[901px]:text-[19px]',
                                chosen,
                            )}
                            key={key}
                        >
                            <input
                                aria-label={name}
                                checked={turn.shown === index}
                                className="peer absolute inset-0 z-1 m-0 size-full cursor-pointer opacity-0"
                                name="site-event"
                                data-index={index}
                                onChange={handlers.handlePick}
                                onClick={handlers.handlePick}
                                type="radio"
                                value={key}
                            />
                            <span className="relative block size-[min(62px,17vw)] scale-[calc(1_+_var(--on)*.1)] rounded-full outline-offset-4 outline-[#f27a63] transition-[scale] duration-500 ease-out peer-focus-visible:outline-3 motion-reduce:transition-none min-[901px]:size-22.5">
                                <svg
                                    aria-hidden="true"
                                    className="absolute inset-0 size-full"
                                    fill="none"
                                    stroke="#eee3dc"
                                    strokeWidth="4"
                                    viewBox="0 0 100 100"
                                >
                                    <circle cx="50" cy="50" r="47" />
                                </svg>
                                <EventRing index={index} />
                                {picture}
                            </span>
                            {name}
                        </label>
                    ))}
                </div>
                {/* The chosen event */}
                <FeedScene onPointerDown={handlers.handlePointerDown} onPointerUp={handlers.handlePointerUp} phoneRate={1.3} rate={1.15}>
                    <FeedLoop play="CARD_TREMBLE">
                        <div
                            className="relative isolate flex touch-pan-y grid-cols-[minmax(0,1fr)_494px] flex-col items-stretch rounded-[30px] px-0 pt-10 pb-0 min-[901px]:grid min-[901px]:flex-row min-[901px]:items-center min-[901px]:rounded-[36px] min-[901px]:py-9.5 min-[901px]:pr-3.5 min-[901px]:pl-16 min-[901px]:max-[1081px]:grid-cols-[minmax(0,1fr)_418px] min-[901px]:max-[1081px]:py-9.5 min-[901px]:max-[1081px]:pr-3.5 min-[901px]:max-[1081px]:pl-10"
                            ref={cardRef}
                        >
                            {children}
                        </div>
                    </FeedLoop>
                </FeedScene>
            </div>
        </EventTurnProvider>
    );
}

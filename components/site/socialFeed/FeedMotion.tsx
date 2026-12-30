'use client';

import { type ComponentProps, createContext, useContext, useMemo } from 'react';

import { Loop } from '@/components/site/shared/motion/Loop';
import { SiteMotion } from '@/components/site/shared/motion/SiteMotion';
import type { SiteMotionProps } from '@/components/site/shared/motion/siteMotionTags';
import { useMediaQuery } from '@/hooks/useMediaQuery';
import { atRate } from '@/lib/site/motion/keyframes';
import { feedMove, type FeedPlay } from '@/lib/site/motion/socialFeed';

type Pace = { rate: number; start: number };

const PaceContext = createContext<Pace>({ rate: 1, start: 0 });

type FeedSceneProps = ComponentProps<typeof SiteMotion> & {
    // How fast it plays, on a phone and on a computer.
    phoneRate?: number;
    rate?: number;
    // Seconds into its turn when it begins.
    start?: number;
};

// A picture of moving pieces at its own pace.
export function FeedScene({ children, phoneRate = 1, rate = 1, start = 0, ...props }: FeedSceneProps) {
    const isWide = useMediaQuery('(min-width: 901px)');
    const pace = useMemo(() => ({ rate: isWide ? rate : phoneRate, start }), [isWide, phoneRate, rate, start]);

    return (
        <SiteMotion {...props}>
            <PaceContext.Provider value={pace}>{children}</PaceContext.Provider>
        </SiteMotion>
    );
}

// Repeats one of the page's movements at the pace of the scene around it.
export function FeedLoop({ play, ...props }: Omit<SiteMotionProps, 'move'> & { play: FeedPlay }) {
    const { rate, start } = useContext(PaceContext);
    return <Loop {...props} move={atRate(feedMove(play), rate, start)} />;
}

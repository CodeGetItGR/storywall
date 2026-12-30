import type { SVGProps } from 'react';

import { FeedLoop } from '@/components/site/socialFeed/FeedMotion';

type FeedTickProps = Pick<SVGProps<SVGPathElement>, 'd' | 'stroke' | 'strokeWidth'> & { duration: number };

// A tick over a 32 by 32 drawing that is drawn, held and wiped away.
export function FeedTick({ duration, ...path }: FeedTickProps) {
    return (
        <FeedLoop as="span" className="absolute inset-0 overflow-hidden" play={['checkWindow', duration]}>
            <FeedLoop as="span" className="absolute inset-0" play={['checkTick', duration]}>
                <svg className="size-full" fill="none" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 32 32">
                    <path {...path} />
                </svg>
            </FeedLoop>
        </FeedLoop>
    );
}

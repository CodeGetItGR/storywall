import { FeedLoop } from '@/components/site/socialFeed/FeedMotion';
import { DASH_COPIES } from '@/lib/site/motion/socialFeed/lines';
import { cn } from '@/lib/utils';

type FlowingLineProps = { className?: string; color?: string; d: string; dash: number; gap: number; height: number; strokeWidth: number };

// A dashed line whose dashes run along it, on a field 100 wide.
export function FlowingLine({ className, color = '#f0a25a', d, dash, gap, height, strokeWidth }: FlowingLineProps) {
    return (
        <svg
            aria-hidden="true"
            className={cn('absolute inset-x-0 top-0 w-full overflow-visible', className)}
            fill="none"
            stroke={color}
            strokeDasharray={`${dash} ${gap}`}
            strokeLinecap="round"
            strokeWidth={strokeWidth}
            viewBox={`0 0 100 ${height}`}
        >
            {DASH_COPIES.map((copy) => (
                <FeedLoop as="g" key={copy} play={['dashTurn', copy, 1.4]}>
                    <path d={d} strokeDashoffset={(-copy * (dash + gap)) / DASH_COPIES.length} />
                </FeedLoop>
            ))}
        </svg>
    );
}

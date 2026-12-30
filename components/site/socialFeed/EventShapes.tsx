import { SHAPE_DRAWINGS } from '@/components/site/socialFeed/eventDrawings';
import { FeedLoop } from '@/components/site/socialFeed/FeedMotion';
import type { EventShape } from '@/lib/site/socialFeed/eventSamples';
import { cn } from '@/lib/utils';

// Where each shape starts, and how far into its way, in seconds.
const PLACES = [
    { className: 'left-[4%] w-7.5', delay: 0 },
    { className: 'left-[14%] w-5', delay: -3.1 },
    { className: 'left-[24%] w-6.5', delay: -5.2 },
    { className: 'left-[70%] w-6', delay: -1.4 },
    { className: 'left-[82%] w-8', delay: -4.1 },
    { className: 'left-[92%] w-5', delay: -2.3 },
    { className: 'left-[48%] w-4.5', delay: -6.3 },
    { className: 'left-[60%] w-7', delay: -7.1 },
];

const LOOKS: Record<EventShape, { colors: string[]; isFalling: boolean; kind: 'float' | 'tumble' }> = {
    petal: { colors: ['text-white', 'text-[#f9c9c4]', 'text-white', 'text-[#fbdcd2]'], isFalling: true, kind: 'float' },
    confetti: { colors: ['text-[#f0686f]', 'text-[#9b7bf0]', 'text-[#ffb347]', 'text-[#3fc3ae]'], isFalling: true, kind: 'tumble' },
    balloon: { colors: ['text-[#8cc8ee]', 'text-[#f6a9c0]'], isFalling: false, kind: 'float' },
    heart: { colors: ['text-[#f0686f]', 'text-[#f9a5a0]', 'text-[#f0686f]', 'text-[#ffc1a6]'], isFalling: false, kind: 'float' },
};

// What drifts behind the event: petals, confetti, balloons or hearts.
export function EventShapes({ shape }: { shape: EventShape }) {
    const { colors, isFalling, kind } = LOOKS[shape];

    return (
        <div aria-hidden="true" className="motion-reduce:hidden">
            {PLACES.map(({ className, delay }, index) => (
                <FeedLoop
                    className={cn('absolute -bottom-12.5', className, colors[index % colors.length])}
                    key={className}
                    play={['drift', kind, delay, isFalling]}
                >
                    <svg className="block w-full overflow-visible" fill="currentColor" viewBox="0 0 24 24">
                        {SHAPE_DRAWINGS[shape]}
                    </svg>
                </FeedLoop>
            ))}
        </div>
    );
}

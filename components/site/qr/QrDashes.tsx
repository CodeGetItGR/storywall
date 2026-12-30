import { Loop } from '@/components/site/shared/motion/Loop';
import { DASHES } from '@/lib/site/motion/qr';
import { cn } from '@/lib/utils';

type QrDashesProps = {
    className?: string;
    // In hundredths of the scene's width.
    left: number;
    length: number;
    top: number;
};

// A dashed line that runs to the right, between two pieces of a scene on a computer.
export function QrDashes({ className, left, length, top }: QrDashesProps) {
    const drawn = length + 1.5;

    return (
        <div
            aria-hidden="true"
            className={cn('absolute h-[.4cqw] overflow-hidden max-[900px]:hidden', className)}
            style={{ left: `${left}cqw`, top: `${top - 0.2}cqw`, width: `${length}cqw` }}
        >
            <Loop move={DASHES} style={{ width: `${drawn}cqw` }}>
                <svg
                    className="block h-[.4cqw] w-full"
                    fill="none"
                    stroke="currentColor"
                    strokeDasharray="7 8"
                    strokeLinecap="round"
                    strokeWidth="2.6"
                    viewBox={`0 0 ${drawn * 10} 4`}
                >
                    <path d={`M1.3 2H${drawn * 10}`} />
                </svg>
            </Loop>
        </div>
    );
}

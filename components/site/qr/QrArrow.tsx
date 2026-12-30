import { Appear } from '@/components/site/shared/motion/Appear';
import { Loop } from '@/components/site/shared/motion/Loop';
import { ARROW_HEAD, ARROW_LINE, ARROW_NOD } from '@/lib/site/motion/qr';

const DRAWING = 'block size-full overflow-visible fill-none stroke-6 [stroke-linecap:round] [stroke-linejoin:round]';

// From the first way to the second.
export function QrArrow() {
    return (
        <Loop
            aria-hidden="true"
            className="relative mx-auto mt-1.5 mb-8 h-16 w-7 min-[901px]:mt-3 min-[901px]:mb-12 min-[901px]:h-23 min-[901px]:w-10"
            move={ARROW_NOD}
        >
            <Appear className="absolute inset-0 origin-[50%_3%]" move={ARROW_LINE}>
                <svg className={DRAWING} viewBox="0 0 40 92">
                    <defs>
                        <linearGradient gradientUnits="userSpaceOnUse" id="qr-arrow" x1="20" x2="20" y1="3" y2="82">
                            <stop offset="0" stopColor="#ff7a72" />
                            <stop offset="1" stopColor="#8a6fe8" />
                        </linearGradient>
                    </defs>
                    <path d="M20 3V80" stroke="url(#qr-arrow)" />
                </svg>
            </Appear>
            <Appear className="absolute inset-0 origin-[50%_89%]" move={ARROW_HEAD}>
                <svg className={DRAWING} viewBox="0 0 40 92">
                    <path d="M7 68L20 82L33 68" stroke="#8a6fe8" />
                </svg>
            </Appear>
        </Loop>
    );
}

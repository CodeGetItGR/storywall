import type { ReactNode } from 'react';

import { Loop } from '@/components/site/shared/motion/Loop';
import type { SiteMove } from '@/lib/site/motion/types';
import { qrPicture } from '@/lib/site/qr';
import { cn } from '@/lib/utils';

// "Someone uploaded photos", on the album's edge.
export function QrToast({ children, className, face, move }: { children: ReactNode; className?: string; face: string; move: SiteMove }) {
    return (
        <Loop
            aria-hidden="true"
            className={cn(
                'absolute z-4 flex items-center gap-2.25 rounded-full bg-white py-1.25 pr-3.25 pl-1.25 text-[min(12.5px,3.36cqw)] leading-[1.2] text-[#444] shadow-[0_18px_34px_-14px_rgba(60,30,40,.55)] min-[901px]:-bottom-4.5 min-[901px]:-left-6.5 min-[901px]:py-1.5 min-[901px]:pr-4.25 min-[901px]:pl-1.5 min-[901px]:text-[14px] min-[901px]:whitespace-nowrap [&_b]:text-[#141414]',
                className,
            )}
            move={move}
        >
            <span className="size-7 flex-none rounded-full bg-cover min-[901px]:size-8.5" style={{ backgroundImage: `url(${qrPicture(face)})` }} />
            <span>{children}</span>
        </Loop>
    );
}

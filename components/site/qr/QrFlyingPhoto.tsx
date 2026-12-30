import { Loop } from '@/components/site/shared/motion/Loop';
import type { SiteMove } from '@/lib/site/motion/types';
import { qrPicture } from '@/lib/site/qr';
import { cn } from '@/lib/utils';

// A photo on its way through a scene. `className` says where it goes, with the variables its movement reads.
export function QrFlyingPhoto({ className, move, picture }: { className?: string; move: SiteMove; picture: string }) {
    return (
        <Loop
            aria-hidden="true"
            className={cn(
                'pointer-events-none absolute top-0 left-0 z-5 aspect-square overflow-hidden rounded-[12px] border-3 border-white shadow-[0_18px_30px_-12px_rgba(60,30,40,.65)] min-[901px]:w-[9.4cqw] min-[901px]:rounded-[17px]',
                className,
            )}
            move={move}
        >
            <div className="size-full bg-cover bg-center" style={{ backgroundImage: `url(${qrPicture(picture)})` }} />
        </Loop>
    );
}

import { cn } from '@/lib/utils';

export type SmallPrintLook = { className: string; photo: string };

// A printed photo with a white edge. Decoration.
export function SmallPrint({ className, photo }: SmallPrintLook) {
    return (
        <span className={cn('absolute rounded-[1cqw] bg-white p-[1.2cqw] shadow-[0_2cqw_4cqw_-1cqw_rgba(40,35,30,.4)]', className)}>
            <span
                className="block size-full rounded-[.6cqw] bg-cover bg-center"
                style={{ backgroundImage: `url(/site/invitation/photo-${photo}.webp)` }}
            />
        </span>
    );
}

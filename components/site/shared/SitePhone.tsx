import type { ReactNode } from 'react';

import { ProtectedImage } from '@/components/common/ProtectedImage';
import { cn } from '@/lib/utils';

// A captured app screen: its file and its real size. A screen taller than the phone shows its top.
export type SiteScreen = { src: string; width: number; height: number };

type SitePhoneProps = {
    alt: string;
    // Its width; the frame follows.
    className?: string;
    // For the one the visitor sees first.
    priority?: boolean;
    screen: SiteScreen;
    sizes?: string;
};

// The dark phone of the boards around anything drawn to fill its screen. Every measure is a share of its width, so it
// keeps its shape at any size.
export function SitePhoneFrame({ children, className }: { children: ReactNode; className?: string }) {
    return (
        <div className={cn('[container-type:inline-size] aspect-[206/417] w-50.5', className)}>
            {/* Frame */}
            <div className="size-full rounded-[16.5cqw] bg-[#15131a] p-[2.9cqw] shadow-[0_34px_60px_-28px_rgba(50,40,50,.7),0_0_0_2px_#cfd0da]">
                {/* Screen */}
                <div className="size-full overflow-hidden rounded-[14.1cqw] bg-[#f4f2fc]">{children}</div>
            </div>
        </div>
    );
}

// The phone around a captured screen.
export function SitePhone({ alt, className, priority = false, screen, sizes = '260px' }: SitePhoneProps) {
    return (
        <SitePhoneFrame className={className}>
            <ProtectedImage
                alt={alt}
                className="size-full object-cover object-top"
                height={screen.height}
                loading={priority ? undefined : 'lazy'}
                priority={priority}
                sizes={sizes}
                src={screen.src}
                width={screen.width}
            />
        </SitePhoneFrame>
    );
}

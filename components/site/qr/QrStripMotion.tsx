'use client';

import type { ReactNode } from 'react';

import { useQrStrip } from '@/hooks/useQrStrip';

// The moving part of the strip under the hero.
export function QrStripMotion({ children }: { children: ReactNode }) {
    const { trackRef, holdProps } = useQrStrip();

    return (
        <div className="size-full overflow-hidden mask-[linear-gradient(90deg,transparent_0,#000_7%,#000_93%,transparent_100%)]" {...holdProps}>
            <div className="flex h-full w-max" ref={trackRef}>
                {children}
            </div>
        </div>
    );
}

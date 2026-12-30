import type { ReactNode } from 'react';

import { SitePhone } from '@/components/site/shared/SitePhone';
import { cn } from '@/lib/utils';

type PhoneSceneProps = {
    alt: string;
    // Drawn over the screen. Place things with screenPlace(): a share of the screen's width.
    children?: ReactNode;
    className?: string;
    phoneClassName?: string;
    screen: { height: number; src: string; width: number };
    sizes: string;
};

// A phone with something happening on its screen.
export function PhoneScene({ alt, children, className, phoneClassName, screen, sizes }: PhoneSceneProps) {
    return (
        <div className={cn('absolute', className)}>
            <SitePhone alt={alt} className={cn('w-full', phoneClassName)} screen={screen} sizes={sizes} />
            <div className="[container-type:inline-size] absolute inset-x-[2.9%] inset-y-[1.433%] overflow-hidden rounded-[15%/7.2%]">{children}</div>
        </div>
    );
}

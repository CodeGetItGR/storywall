import type { ReactNode } from 'react';

import { ProtectedImage } from '@/components/common/ProtectedImage';
import type { SiteScreen } from '@/components/site/shared/SitePhone';

export const PHONE_SCREEN_SIZES = '(min-width: 901px) 220px, 32vw';

type PhoneScreenProps = {
    alt: string;
    // Drawn over the screen. 1cqw is a hundredth of the screen's width, which is 390 pixels in the app.
    children?: ReactNode;
    // How far down the screen the phone shows, as a part of its height.
    from?: number;
    screen: SiteScreen;
};

// A captured screen with moving pieces drawn over it.
export function PhoneScreen({ alt, children, from = 0, screen }: PhoneScreenProps) {
    return (
        <div className="@container relative size-full overflow-hidden bg-white">
            <ProtectedImage
                alt={alt}
                className="h-auto w-full max-w-none"
                height={screen.height}
                loading="lazy"
                sizes={PHONE_SCREEN_SIZES}
                src={screen.src}
                style={{ transform: `translateY(${-from * 100}%)` }}
                width={screen.width}
            />
            <div aria-hidden="true" className="absolute inset-0 motion-reduce:hidden">
                {children}
            </div>
        </div>
    );
}

import { useTranslations } from 'next-intl';
import type { ReactNode } from 'react';

import { ShowcasePicture } from '@/components/site/shared/ShowcasePicture';
import type { ShowcaseDevice as Device } from '@/hooks/useSiteShowcase';
import type { InvitationThemeCardDto } from '@/lib/invitation/themeCatalogue';
import { cn } from '@/lib/utils';

// The boards' frames. On a phone each one takes the height that leaves the rest of the showcase on screen.
const FRAMES: Record<Device, string> = {
    phone: 'aspect-1/2 h-[clamp(300px,100svh-452px,440px)] rounded-[34px] min-[601px]:aspect-auto min-[601px]:h-132 min-[601px]:w-66.5 min-[601px]:rounded-[44px]',
    tablet: 'aspect-[400/528] h-[clamp(300px,100svh-452px,440px)] rounded-[22px] min-[601px]:aspect-auto min-[601px]:h-132 min-[601px]:w-100 min-[601px]:rounded-[30px]',
    laptop: 'aspect-16/10 w-full rounded-t-[16px] rounded-b-[6px] min-[601px]:aspect-auto min-[601px]:h-87.5 min-[901px]:w-140 min-[901px]:max-w-full',
};

// How wide the picture is drawn. A design's picture has a phone's shape (277 by 480), so the frame's height decides: 510px
// inside on a computer, at most 426px on a phone. The laptop draws it smaller; one size for all keeps a change of device
// from loading it again.
const PICTURE_SIZES = '(min-width: 601px) 295px, 246px';

type ShowcaseDeviceProps = {
    // What stands under the picture.
    children?: ReactNode;
    className?: string;
    device: Device;
    theme: InvitationThemeCardDto;
};

// The picked design in the picked device.
export function ShowcaseDevice({ children, className, device, theme }: ShowcaseDeviceProps) {
    const t = useTranslations('SiteShared.showcase');

    return (
        <div className={cn('flex w-full flex-col items-center', className)}>
            <div
                className={cn(
                    'relative overflow-hidden border-7 border-[#e7e7e7] transition-[width,height,border-radius] duration-400 motion-reduce:transition-none min-[601px]:border-9',
                    device === 'phone' ? 'bg-white' : 'bg-[#f6f1ec]',
                    FRAMES[device],
                )}
            >
                <ShowcasePicture
                    alt={t('pictureAlt', { name: theme.name })}
                    className={device === 'phone' ? 'object-cover object-top' : 'object-contain'}
                    key={theme.slug}
                    sizes={PICTURE_SIZES}
                    theme={theme}
                />
            </div>
            {/* The laptop's base */}
            {device === 'laptop' && (
                <div aria-hidden="true" className="-mt-0.5 hidden h-3 w-160 max-w-full rounded-b-[14px] bg-[#e7e7e7] min-[601px]:block" />
            )}
            {children}
        </div>
    );
}

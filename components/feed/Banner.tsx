import type { ReactNode } from 'react';

import { ProtectedImage } from '@/components/common/ProtectedImage';
import { BannerFallback } from '@/components/feed/BannerFallback';
import { BannerOverlay } from '@/components/feed/BannerOverlay';
import { BannerTitle } from '@/components/feed/BannerTitle';
import { BANNER_IMAGE_SIZES } from '@/lib/feed/bannerImage';

export function Banner({
    image,
    illustrationUrl = null,
    onIllustrationError,
    title,
    actions,
    glowVisible,
    fallbackActionHref,
    fallbackActionLabel,
    titleBelow = false,
}: {
    image: string | null;
    // A theme's illustration. Takes the cover's place, and so also the "add cover photo" prompt's.
    illustrationUrl?: string | null;
    // The illustration's URL can 404 once an admin replaces the art; lets the page refetch the event.
    onIllustrationError?: () => void;
    title: string;
    actions?: ReactNode;
    glowVisible: boolean;
    fallbackActionHref?: string;
    fallbackActionLabel?: string;
    // The title under the photo instead of over it: a new event's invitation.
    titleBelow?: boolean;
}) {
    // Illustration mode: the art sits clean on the theme colour and the title goes below it in
    // dark ink. The cover-photo overlay (dark gradient, white title) would only muddy it.
    if (illustrationUrl) {
        return (
            <div className="relative w-full px-2">
                <div className="relative isolate overflow-hidden rounded-[1.5rem]">
                    <div className="relative aspect-16/11 w-full bg-event">
                        <ProtectedImage
                            src={illustrationUrl}
                            alt={title}
                            fill
                            className="object-contain"
                            preload
                            sizes={BANNER_IMAGE_SIZES}
                            onError={onIllustrationError}
                        />
                    </div>
                    <div className="absolute inset-y-0 right-0 z-20 flex flex-col justify-between p-3">
                        <div className="flex h-full flex-col items-end justify-between gap-2">{actions}</div>
                    </div>
                </div>
                <BannerTitle title={title} />
            </div>
        );
    }

    return (
        <div className="relative w-full px-2">
            {/* Banner */}
            <div className="relative isolate overflow-hidden rounded-[1.5rem]">
                <div className="relative aspect-16/11 w-full">
                    {image ? (
                        <ProtectedImage src={image} alt={title} fill className="object-cover" preload sizes={BANNER_IMAGE_SIZES} />
                    ) : (
                        <BannerFallback actionHref={fallbackActionHref} actionLabel={fallbackActionLabel} />
                    )}
                </div>
                {titleBelow ? (
                    <div className="absolute top-0 right-0 z-20 flex flex-col items-end gap-2 p-3">{actions}</div>
                ) : (
                    <BannerOverlay title={title} actions={actions} glowVisible={glowVisible} />
                )}
            </div>
            {titleBelow && <BannerTitle title={title} />}
        </div>
    );
}

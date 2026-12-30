import { getTranslations } from 'next-intl/server';
import type { ReactNode } from 'react';

import { ProtectedImage } from '@/components/common/ProtectedImage';
import { Loop } from '@/components/site/shared/motion/Loop';
import { SITE_SERIF } from '@/components/site/shared/siteStyles';
import type { Locale } from '@/i18n/config';
import type { SiteMove } from '@/lib/site/motion/types';
import { qrPicture } from '@/lib/site/qr';
import { cn } from '@/lib/utils';

export type QrAlbumPhoto = {
    alt: 'dress' | 'earring' | 'church' | 'arrival' | 'table' | 'dance' | 'party' | 'crowd' | 'seaside' | 'evening';
    isVideo?: boolean;
    // How it comes in, for one that arrives while the visitor watches.
    move?: SiteMove;
    // A phone shows fewer.
    onPhone?: boolean;
    picture: string;
};

type QrAlbumProps = {
    // The notes about new photos.
    children: ReactNode;
    className?: string;
    gridClassName?: string;
    headClassName?: string;
    locale: Locale;
    photos: readonly QrAlbumPhoto[];
};

// The couple's album as a white card.
export async function QrAlbum({ children, className, gridClassName, headClassName, locale, photos }: QrAlbumProps) {
    const t = await getTranslations({ locale, namespace: 'SiteQr.collection.album' });

    return (
        <div
            className={cn(
                'absolute rounded-[20px] bg-white p-[3cqw] shadow-[0_34px_64px_-32px_rgba(90,40,50,.55)] min-[901px]:left-[65.6cqw] min-[901px]:w-[33.4cqw] min-[901px]:rounded-[28px] min-[901px]:p-[1.7cqw]',
                className,
            )}
        >
            {/* Whose it is */}
            <div className={cn('flex items-start justify-between gap-2 min-[901px]:h-[6.6cqw]', headClassName)}>
                <p className="min-w-0">
                    <small className="mb-1 block text-[min(9.5px,2.55cqw)] leading-none font-bold tracking-[.1em] text-[#8d857f] uppercase min-[901px]:mb-1.5 min-[901px]:text-[10.5px]">
                        {t('label')}
                    </small>
                    <b
                        className={cn(
                            SITE_SERIF,
                            'block text-[min(15.8px,4.25cqw)] leading-[1.1] font-normal whitespace-nowrap min-[901px]:text-[22px] min-[901px]:max-[1080px]:text-[18px]',
                        )}
                    >
                        {t('couple')}
                    </b>
                </p>
                <span className="mt-1.5 rounded-full bg-[#e2f7ea] px-2.75 py-1.75 text-[12px] leading-none font-bold whitespace-nowrap text-[#157a48] max-[900px]:hidden">
                    {t('quality')}
                </span>
            </div>
            {/* Photos */}
            <div className={cn('grid gap-[1.6cqw] min-[901px]:grid-cols-3 min-[901px]:gap-[.9cqw]', gridClassName)}>
                {photos.map(({ alt, isVideo = false, move, onPhone = true, picture }) => {
                    const photo = (
                        <ProtectedImage
                            alt={t(`pictures.${alt}`)}
                            className="size-full object-cover"
                            height={664}
                            loading="lazy"
                            sizes="(max-width: 900px) 20vw, 100px"
                            src={qrPicture(picture)}
                            width={612}
                        />
                    );
                    return (
                        <div
                            className={cn(
                                'relative aspect-square overflow-hidden rounded-[12px] bg-[#f8eeea] min-[901px]:rounded-[17px]',
                                !onPhone && 'max-[900px]:hidden',
                            )}
                            key={picture}
                        >
                            {move ? (
                                <Loop className="size-full" move={move}>
                                    {photo}
                                </Loop>
                            ) : (
                                photo
                            )}
                            {isVideo && (
                                <span
                                    aria-hidden="true"
                                    className="absolute inset-0 m-auto grid size-6.5 place-items-center rounded-full bg-white/92 min-[901px]:size-8"
                                >
                                    <span className="ml-0.5 border-y-5 border-l-8 border-y-transparent border-l-[#141414] min-[901px]:border-y-6 min-[901px]:border-l-10" />
                                </span>
                            )}
                        </div>
                    );
                })}
            </div>
            {children}
        </div>
    );
}

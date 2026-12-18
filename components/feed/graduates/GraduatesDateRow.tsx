'use client';

import Image from 'next/image';
import { useTranslations } from 'next-intl';

import { type EventInfoEvent,EventInfoSection } from '@/components/feed/EventInfoSection';
import { FeedGiftButton } from '@/components/feed/FeedGiftButton';
import { GraduatesSheet } from '@/components/feed/graduates/GraduatesSheet';
import { useFeedGift } from '@/hooks/useFeedGift';
import { useGraduatesRow } from '@/hooks/useGraduatesRow';
import type { EventDetailResponseDto } from '@/lib/api/types';
import type { GraduatePhotoContext, GraduatesRowButton } from '@/lib/feedGraduates';
import type { Graduate } from '@/lib/invitation/sections';

type GraduatesDateRowProps = {
    event: EventInfoEvent & Pick<EventDetailResponseDto, 'eventType'>;
    placeHref: string | null;
    wishlist: boolean;
    graduates: readonly Graduate[];
    media: GraduatePhotoContext;
    editing: boolean;
    className?: string;
};

// The round buttons here are a little larger than the banner's, on the page rather than on a photo.
const ROUND = 'h-11 w-11 bg-background ring-1 ring-ink/6 shadow-[0_4px_14px_rgba(36,31,26,0.14)]';
// A round button in the middle of the row needs more room under the switch, or it stacks against the switch's pencil.
const GAP = { middle: 'mt-7', plain: 'mt-3' };

// The date and place row under a Graduation event's top (KAN-306), in both modes. The place opens the ceremony; the
// Graduates button (two or more graduates) opens the sheet with each one's degree and university; the gift button
// joins it. A lone button sits in the middle of the row, two on a line under it.
export function GraduatesDateRow({ event, placeHref, wishlist, graduates, media, editing, className = 'w-full px-4' }: GraduatesDateRowProps) {
    const t = useTranslations('FeedPage');
    const gift = useFeedGift(event, wishlist);
    const row = useGraduatesRow({ graduateCount: graduates.length, gift: Boolean(gift.giftHref), editing });

    const button = (kind: GraduatesRowButton) =>
        kind === 'gift' ? (
            gift.giftHref && <FeedGiftButton key="gift" href={gift.giftHref} name={gift.giftName} className={ROUND} />
        ) : (
            <button
                key="graduates"
                type="button"
                onClick={row.openSheet}
                aria-label={t('graduates')}
                title={t('graduates')}
                className={`inline-flex items-center justify-center rounded-full transition-transform hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${ROUND}`}
            >
                <Image src="/icons/sections/graduates.svg" alt={t('graduates')} width={24} height={24} className="h-6 w-6" unoptimized />
            </button>
        );

    return (
        <>
            {/* Date, place and buttons */}
            <EventInfoSection
                event={event}
                placeHref={placeHref}
                className={`${row.middle.length > 0 ? GAP.middle : GAP.plain} ${className}`}
                middle={row.middle.length > 0 ? row.middle.map(button) : undefined}
                below={row.below.length > 0 ? row.below.map(button) : undefined}
            />

            {/* Graduates */}
            {graduates.length > 1 && <GraduatesSheet open={row.sheetOpen} onClose={row.closeSheet} graduates={graduates} media={media} />}
        </>
    );
}

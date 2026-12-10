'use client';

import { FeedGalleryBlock } from '@/components/feed/modules/FeedGalleryBlock';
import { FeedVendorsBlock } from '@/components/feed/modules/FeedVendorsBlock';
import { FeedVendorSheet } from '@/components/feed/modules/FeedVendorSheet';
import { FeedWishbookBlock } from '@/components/feed/modules/FeedWishbookBlock';
import { AskDatesSheetFor } from '@/components/vendors/inquiries/AskDatesSheetFor';
import { useFeedGalleryBlock } from '@/hooks/useFeedGalleryBlock';
import { useFeedVendorsBlock } from '@/hooks/useFeedVendorsBlock';
import { useFeedWishbookBlock } from '@/hooks/useFeedWishbookBlock';
import type { EventDetailResponseDto } from '@/lib/api/types';

type Props = { event: EventDetailResponseDto; available: boolean; underTools: boolean };

// The feed's Gallery block with the event's photos (KAN-299).
export function FeedGalleryModule({ event, available, underTools }: Props) {
    return <FeedGalleryBlock {...useFeedGalleryBlock(event, available)} underTools={underTools} />;
}

// The feed's Wishbook block with the event's wishes (KAN-299).
export function FeedWishbookModule({ event, available, underTools }: Props) {
    return <FeedWishbookBlock {...useFeedWishbookBlock(event, available)} underTools={underTools} />;
}

// The feed's Vendors block with the event's listed vendors, the sheet a row opens and a partner's ask sheet (KAN-296).
export function FeedVendorsModule({ event, underTools }: Omit<Props, 'available'>) {
    const block = useFeedVendorsBlock(event);
    return (
        <>
            <FeedVendorsBlock name={block.name} vendors={block.vendors} loading={block.loading} onOpen={block.open} underTools={underTools} />

            {/* Vendor card */}
            <FeedVendorSheet vendor={block.opened} onClose={block.close} onOpenLink={block.onOpenLink} onAsk={block.onAsk} />

            {/* Ask sheet */}
            <AskDatesSheetFor ask={block.ask} />
        </>
    );
}

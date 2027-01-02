'use client';

import { FeedModuleBlock } from '@/components/feed/layout/FeedModuleBlock';
import { FeedGalleryBlock } from '@/components/feed/modules/FeedGalleryBlock';
import { FeedGiftBlock } from '@/components/feed/modules/FeedGiftBlock';
import { FeedWishbookBlock } from '@/components/feed/modules/FeedWishbookBlock';
import { useFeedGalleryBlock } from '@/hooks/useFeedGalleryBlock';
import { useFeedWishbookBlock } from '@/hooks/useFeedWishbookBlock';
import { type TypedGiftAccount, useInvitationGift } from '@/hooks/useInvitationGift';
import { useModuleCopy } from '@/hooks/useModuleCopy';
import type { EventDetailResponseDto } from '@/lib/api/types';
import { feedModuleToolHref } from '@/lib/feedModuleBlocks';
import { useIsHost } from '@/providers/EventProvider';

type Props = { event: EventDetailResponseDto; available: boolean; underTools: boolean };

// The feed's Gallery block with the event's photos (KAN-299).
export function FeedGalleryModule({ event, available, underTools }: Props) {
    return <FeedGalleryBlock {...useFeedGalleryBlock(event, available)} underTools={underTools} />;
}

// The feed's Wishbook block with the event's wishes (KAN-299). asGuest: drawn for a host as a guest will see it.
export function FeedWishbookModule({ event, available, underTools, asGuest = false }: Props & { asGuest?: boolean }) {
    return <FeedWishbookBlock {...useFeedWishbookBlock(event, available, asGuest)} underTools={underTools} />;
}

// The invitation's Gifts block with the event's gift account. Without one, a host gets the card that opens its page, to add
// it (in edit mode it also holds the block's tools), and a guest nothing. typed: the account as typed in the setup guide.
export function FeedGiftModule({ event, available, underTools, asGuest = false, typed }: Props & { asGuest?: boolean; typed?: TypedGiftAccount }) {
    const { account, loading } = useInvitationGift(event.id, typed);
    const name = useModuleCopy(event.eventType)('wishlist').name;
    const isHost = useIsHost();

    if (account) return <FeedGiftBlock name={name} account={account} underTools={underTools} />;
    if (!underTools && (loading || asGuest || !isHost)) return null;
    return (
        <FeedModuleBlock
            module="wishlist"
            eventType={event.eventType}
            href={feedModuleToolHref(event.id, 'wishlist')}
            available={available}
            underTools={underTools}
        />
    );
}

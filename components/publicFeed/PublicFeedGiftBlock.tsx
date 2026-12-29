'use client';

import { FeedGiftBlock } from '@/components/feed/modules/FeedGiftBlock';
import type { InvitationGiftAccount } from '@/hooks/useInvitationGift';
import { useModuleCopy } from '@/hooks/useModuleCopy';
import type { EventTypeConvention } from '@/lib/api/types';

// The invitation's Gifts block for a guest with no account: the account comes with the public read.
export function PublicFeedGiftBlock({ eventType, account }: { eventType: EventTypeConvention; account: InvitationGiftAccount }) {
    const name = useModuleCopy(eventType)('wishlist').name;
    return <FeedGiftBlock name={name} account={account} />;
}

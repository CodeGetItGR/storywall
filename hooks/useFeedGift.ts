'use client';

import { useGiftAccount } from '@/hooks/useGiftAccount';
import { useModuleCopy } from '@/hooks/useModuleCopy';
import type { EventDetailResponseDto } from '@/lib/api/types';
import { routes } from '@/lib/routes';

// The feed's round gift button: its page while the event has a gift account (null otherwise), and its name.
export function useFeedGift(event: Pick<EventDetailResponseDto, 'id' | 'eventType'>, wishlist: boolean) {
    const gifts = useGiftAccount(event.id);
    const giftName = useModuleCopy(event.eventType)('wishlist').name;
    const showsGift = wishlist && !gifts.isLoading && Boolean(gifts.data);
    return { giftHref: showsGift ? routes.events.tools.gifts(event.id) : null, giftName };
}

'use client';

import { GoogleTag } from '@/components/consent/GoogleTag';
import { MetaPixel } from '@/components/consent/MetaPixel';
import { TikTokPixel } from '@/components/consent/TikTokPixel';
import { useAuth } from '@/hooks/useAuth';
import { useTikTokUser } from '@/hooks/useTikTokPixel';
import type { OrderSummaryDto } from '@/lib/api/types';

type CheckoutConversionTagsProps = {
    // The paid order, once known.
    purchase: OrderSummaryDto | null;
};

// The ad tags that report a purchase, each only with the visitor's consent.
// Meta and TikTok also get the signed-in host to match the purchase to an ad.
export function CheckoutConversionTags({ purchase }: CheckoutConversionTagsProps) {
    const { user, isBootstrapping } = useAuth();
    const tiktokUser = useTikTokUser({ user, isBootstrapping });

    return (
        <>
            <GoogleTag purchase={purchase} />
            <MetaPixel purchase={purchase} email={isBootstrapping ? undefined : (user?.email ?? null)} />
            <TikTokPixel purchase={purchase} user={tiktokUser} />
        </>
    );
}

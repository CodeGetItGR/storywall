import { useTranslations } from 'next-intl';
import { useCallback } from 'react';

import type { MediaResponseDto } from '@/lib/api/types';

type DescribedMedia = Pick<MediaResponseDto, 'anonymousUploaderName' | 'mediaType' | 'proCredit'>;

// What a gallery photo or video is called for people who can't see it: whose it is when the item says so,
// "Guest photo" otherwise. Never the file name.
export function useMediaAlt(): (media: DescribedMedia) => string {
    const t = useTranslations('ImageAlt');
    const tTypes = useTranslations('Vendors.types');

    return useCallback(
        ({ anonymousUploaderName, mediaType, proCredit }) => {
            const isVideo = mediaType === 'VIDEO';
            // The same name as the credit under the photo (ProCreditLine).
            const name = proCredit ? (proCredit.businessName ?? tTypes(proCredit.vendorType)) : anonymousUploaderName?.trim();
            if (name) return t(isVideo ? 'videoBy' : 'photoBy', { name });
            return t(isVideo ? 'guestVideo' : 'guestPhoto');
        },
        [t, tTypes],
    );
}

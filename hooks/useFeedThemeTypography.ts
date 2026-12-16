'use client';

import { useLocale } from 'next-intl';
import { useMemo } from 'react';

import type { FontPairings } from '@/components/saveMyDate/editor/typography/FontPairingSetting';
import { useInvitationFonts } from '@/hooks/useAdminInvitationThemes';
import type { FeedEditSession } from '@/hooks/useFeedEditSession';
import { useHostTypography } from '@/hooks/useHostTypography';
import type { EventDetailResponseDto } from '@/lib/api/types';
import { feedEventData, feedEventDetails } from '@/lib/feedEventDetails';
import { feedTypographyPreviewCopy } from '@/lib/invitation/hostTypography';

type ThemeTypographySession = Pick<FeedEditSession, 'store' | 'document' | 'themeSlug'>;

// The font pairings in edit mode's Theme sheet (KAN-338), drawn on the event's title and date. Only while the feed
// wears a Save my date design: null on "No theme", where nothing is read.
export function useFeedThemeTypography(event: EventDetailResponseDto, session: ThemeTypographySession): FontPairings | null {
    const locale = useLocale();
    const onDesign = session.themeSlug !== '';
    const fonts = useInvitationFonts(onDesign);
    const preview = useMemo(
        () => feedTypographyPreviewCopy(event.title, feedEventDetails(feedEventData(event)).iso, locale === 'en' ? 'en' : 'el'),
        [event, locale],
    );
    const typography = useHostTypography({
        store: session.store,
        document: session.document,
        eventType: event.eventType,
        uploadedFonts: fonts.data,
        preview,
        enabled: onDesign,
    });
    return onDesign ? typography : null;
}

'use client';

import { useLocale } from 'next-intl';
import { useMemo, useState } from 'react';

import { useInvitationFonts } from '@/hooks/useAdminInvitationThemes';
import { useSectionCopy } from '@/hooks/useSectionCopy';
import { useSectionHinter } from '@/hooks/useSectionHinter';
import { useThemeSampleSections } from '@/hooks/useThemeSampleSections';
import { buildFeedSectionPreviews, type FeedSectionPreviews } from '@/lib/feedSectionPreview';
import type { InvitationDocument } from '@/lib/invitation/document';
import type { InvitationEventData } from '@/lib/invitation/eventLinks';
import type { NewSectionType } from '@/lib/invitation/newSection';
import type { MediaResolver, RenderContext } from '@/lib/invitation/render';
import type { ThemeDesign } from '@/lib/invitation/theme';

export type { FeedSectionPreview, FeedSectionPreviews } from '@/lib/feedSectionPreview';

type FeedSectionPreviewsInput = {
    types: NewSectionType[];
    // The session's theme: its slug ('' on the wall theme) for the samples, its design for the look.
    themeSlug: string;
    document: InvitationDocument;
    theme: ThemeDesign;
    media: MediaResolver;
    eventType: string;
    // Only while the picker is open.
    enabled: boolean;
    // The event's date and places: the Places card draws them as the feed does (KAN-330).
    eventDetails?: RenderContext['eventDetails'];
    // The event, for the Date card's date.
    eventData?: InvitationEventData;
    // The one colour the page has behind a design made of files (KAN-363).
    pageColor?: string;
};

// The Add section cards' pictures, drawn in the theme edit mode shows; Date, Countdown and Places with the event's
// values, as the feed draws them (KAN-330). Built only while the picker is open; while it
// closes (and until it opens again) the last cards stay, so the sheet doesn't change as it slides away. Null until
// it first opens. The samples load whether or not it is open, so the cards don't change on first open either.
export function useFeedSectionPreviews({
    types,
    themeSlug,
    document,
    theme,
    media,
    eventType,
    enabled,
    eventDetails,
    eventData,
    pageColor,
}: FeedSectionPreviewsInput): FeedSectionPreviews | null {
    const locale = useLocale();
    const text = useSectionCopy();
    const hint = useSectionHinter(eventType);
    const samples = useThemeSampleSections(themeSlug || null, { feed: true });
    const fonts = useInvitationFonts(true);
    const fontList = fonts.data;

    const live = useMemo(
        () =>
            enabled
                ? buildFeedSectionPreviews({
                      types,
                      document,
                      theme,
                      media,
                      eventType,
                      samples,
                      fonts: fontList ?? [],
                      locale,
                      text,
                      hint,
                      eventDetails,
                      eventData,
                      pageColor,
                  })
                : null,
        [enabled, types, document, theme, media, eventType, samples, fontList, locale, text, hint, eventDetails, eventData, pageColor],
    );
    const [last, setLast] = useState(live);
    if (live && live !== last) setLast(live);

    return live ?? last;
}

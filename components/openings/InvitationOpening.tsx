'use client';

import { useLocale } from 'next-intl';

import { OpeningBoundary } from '@/components/openings/OpeningBoundary';
import { OpeningOverlay } from '@/components/openings/OpeningOverlay';
import type { FeedTopView } from '@/hooks/useFeedTop';
import type { InvitationOpeningState } from '@/hooks/useInvitationOpening';
import type { EventDetailResponseDto } from '@/lib/api/types';
import { openingWords } from '@/lib/openings/openingWords';

type InvitationOpeningProps = { opening: InvitationOpeningState; event: EventDetailResponseDto; view: FeedTopView };

// The invitation's opening while it plays, over the page (the member feed and the signed-out one).
export function InvitationOpening({ opening, event, view }: InvitationOpeningProps) {
    const locale = useLocale();
    if (!opening.shown) return null;

    return (
        <OpeningBoundary onFail={opening.end}>
            <OpeningOverlay
                opening={opening.shown}
                words={openingWords(event, locale)}
                lang={view.lang}
                fontFaces={view.fontFaces}
                onUp={opening.markUp}
                onSeen={opening.markSeen}
                onEnd={opening.end}
            />
        </OpeningBoundary>
    );
}

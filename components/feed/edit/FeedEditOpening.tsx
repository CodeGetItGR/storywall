'use client';

import { OpeningBoundary } from '@/components/openings/OpeningBoundary';
import { OpeningOverlay } from '@/components/openings/OpeningOverlay';
import type { ShownOpening } from '@/hooks/useInvitationOpening';
import type { OpeningWords } from '@/lib/openings/opening';

type FeedEditOpeningProps = {
    shown: ShownOpening | null;
    words: OpeningWords;
    lang: string;
    fontFaces: string;
    onEnd: () => void;
};

// The opening previewed from the Theme sheet, as a guest sees it. One that throws leaves the host in the sheet, with
// every unsaved edit.
export function FeedEditOpening({ shown, words, lang, fontFaces, onEnd }: FeedEditOpeningProps) {
    if (!shown) return null;

    return (
        <OpeningBoundary onFail={onEnd}>
            <OpeningOverlay opening={shown} words={words} lang={lang} fontFaces={fontFaces} onEnd={onEnd} />
        </OpeningBoundary>
    );
}

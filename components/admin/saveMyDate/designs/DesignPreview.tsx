'use client';

import * as Sentry from '@sentry/nextjs';
import { useLocale } from 'next-intl';
import { useMemo } from 'react';

import { DESIGN_FONT_CLASSES } from '@/components/designs/designFonts';
import { GuestProof } from '@/components/designs/proof/GuestProof';
import { proofSampleOf } from '@/components/designs/proof/proofSamples';
import type { FeedDesign } from '@/lib/designs/feedDesign';
import { designFontFamily } from '@/lib/designs/fonts';
import { type InvitationFontDto, uploadedFontFaceCss } from '@/lib/invitation/uploadedFonts';
import { cn } from '@/lib/utils';

export type DesignPreviewWidth = 'phone' | 'desktop';

type DesignPreviewProps = {
    design: FeedDesign;
    // What it is made for, so the sample event is one of those.
    eventType: string;
    fonts: InvitationFontDto[];
    width: DesignPreviewWidth;
    // A story is pictured without movement.
    still?: boolean;
    // It threw while it was drawn.
    onBrokenAction: () => void;
};

// A version as a guest sees it, with a sample event. A design measures itself by the element it is in, so a narrow one
// draws its phone layout without a page of its own.
export function DesignPreview({ design: { pack, urls }, eventType, fonts, width, still, onBrokenAction }: DesignPreviewProps) {
    const lang = useLocale() === 'en' ? 'en' : 'el';
    const drawn = useMemo(
        () => ({ pack, urls, fonts: { title: designFontFamily(pack.fonts.title, fonts), body: designFontFamily(pack.fonts.body, fonts) } }),
        [fonts, pack, urls],
    );
    const sample = useMemo(() => proofSampleOf(eventType), [eventType]);
    const faces = useMemo(() => uploadedFontFaceCss(fonts, pack.fonts), [fonts, pack]);
    return (
        <div
            className={cn(DESIGN_FONT_CLASSES, 'mx-auto overflow-hidden rounded-xl border border-border bg-white', width === 'phone' && 'max-w-97.5')}
        >
            {faces && <style>{faces}</style>}
            <Sentry.ErrorBoundary onError={onBrokenAction}>
                <GuestProof key={eventType} design={drawn} lang={lang} still={still} {...sample} />
            </Sentry.ErrorBoundary>
        </div>
    );
}

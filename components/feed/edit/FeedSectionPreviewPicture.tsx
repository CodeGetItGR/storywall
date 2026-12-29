'use client';

import * as Sentry from '@sentry/nextjs';
import dynamic from 'next/dynamic';
import { Suspense } from 'react';

import { FeedGalleryPlaceholder } from '@/components/feed/edit/FeedGalleryPlaceholder';
import { FeedLook } from '@/components/feed/layout/FeedLook';
import { InvitationSection } from '@/components/saveMyDate/invitation/InvitationSection';
import type { FeedTopDesign } from '@/hooks/useFeedTop';
import { designDraws, hasDesignPlain } from '@/lib/designs/savedDesign';
import type { FeedSectionPreview } from '@/lib/feedSectionPreview';
import type { RenderContext } from '@/lib/invitation/render';

// Loaded only for a design made of files, like the page itself (LazyFeedDesignTop). If that fails, the app's own picture stands.
const DesignSectionPicture = dynamic(() => import('@/components/designs/feed/DesignSectionPicture').then((module) => module.DesignSectionPicture));

type FeedSectionPreviewPictureProps = {
    preview: FeedSectionPreview;
    ctx: RenderContext;
    lang: string;
    fontFaces: string;
    // The invitation is on a design made of files (KAN-363), which draws the sections it has a look for, and may have a sheet for the rest.
    design?: FeedTopDesign | null;
};

// A live picture of a block the host may add (plan 5's preview), drawn at twice the box's width and halved. zoom, not a
// scale transform, so the box is only as tall as the halved block. A gallery with no photos shows empty tiles. Inert: a
// block can draw buttons of its own (FAQ).
export function FeedSectionPreviewPicture({ preview, ctx: shared, lang, fontFaces, design = null }: FeedSectionPreviewPictureProps) {
    const { section, placeholder } = preview;
    const ctx = preview.ctx ?? shared;
    const plain = (
        <FeedLook ctx={shared} lang={lang} fontFaces={fontFaces}>
            <InvitationSection section={section} index={1} ctx={ctx} />
        </FeedLook>
    );
    return (
        <div aria-hidden="true" inert className="pointer-events-none overflow-hidden">
            {placeholder ? (
                <FeedGalleryPlaceholder />
            ) : (
                <div className="[zoom:0.5]">
                    {design && (designDraws(design, section) || hasDesignPlain(design)) ? (
                        <Sentry.ErrorBoundary fallback={plain}>
                            <Suspense fallback={plain}>
                                <DesignSectionPicture design={design} section={section} ctx={ctx} lang={lang} plain={plain} />
                            </Suspense>
                        </Sentry.ErrorBoundary>
                    ) : (
                        plain
                    )}
                </div>
            )}
        </div>
    );
}

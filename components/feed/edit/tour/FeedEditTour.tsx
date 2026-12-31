'use client';

import { useTranslations } from 'next-intl';
import { createPortal } from 'react-dom';

import { FeedTourAddRows } from '@/components/feed/edit/tour/FeedTourAddRows';
import { FeedTourBlockToolRows } from '@/components/feed/edit/tour/FeedTourBlockToolRows';
import { FeedTourPhotoRows } from '@/components/feed/edit/tour/FeedTourPhotoRows';
import { FeedTourTextRows } from '@/components/feed/edit/tour/FeedTourTextRows';
import { FeedTourThemeRows } from '@/components/feed/edit/tour/FeedTourThemeRows';
import { EditorTourOverlay } from '@/components/saveMyDate/editor/tour/EditorTourOverlay';
import type { EditorTourState } from '@/hooks/useEditorTour';
import { type FeedTourExtras, type FeedTourPhotoTool, type FeedTourStep, type FeedTourStepId, NO_FEED_TOUR_EXTRAS } from '@/lib/feedEditTour';

type FeedEditTourProps = {
    tour: EditorTourState<FeedTourStep>;
    photoTools: readonly FeedTourPhotoTool[];
    // The newer tools (KAN-343), as rows under the steps that cover them.
    extras?: FeedTourExtras;
};

// The feed editor's tour (KAN-339) over edit mode, with the Save my date editor's card and spotlight. Its text is the
// Save my date tour's where it fits. Drawn on the body, above the feed's sticky header and its blocks' own layers.
export function FeedEditTour({ tour, photoTools, extras = NO_FEED_TOUR_EXTRAS }: FeedEditTourProps) {
    const t = useTranslations('InvitationEditor');
    const tFeed = useTranslations('FeedEditor');
    const { step } = tour;
    if (!step) return null;

    const copy: Record<FeedTourStepId, { title: string; body: string }> = {
        welcome: { title: t('tour.welcomeTitle'), body: tFeed('tour.welcomeBody') },
        text: { title: t('tour.textTitle'), body: tFeed('tour.textBody') },
        add: { title: t('tour.addTitle'), body: tFeed('tour.addBody') },
        sectionTools: { title: t('tour.sectionToolsTitle'), body: tFeed('tour.sectionToolsBody') },
        photos: { title: t('tour.photosTitle'), body: t('tour.photosBody') },
        themes: { title: tFeed('themes'), body: tFeed('tour.themesBody') },
        preview: { title: t('preview'), body: tFeed('tour.previewBody') },
        save: { title: tFeed('tour.saveTitle'), body: tFeed('tour.saveBody') },
        publish: { title: t('tour.publishTitle'), body: t('tour.publishBody') },
    };

    return createPortal(
        <EditorTourOverlay tour={tour} stepId={step.id} target={step.target} title={copy[step.id].title} body={copy[step.id].body}>
            {step.id === 'text' && extras.readyTexts && <FeedTourTextRows />}
            {step.id === 'add' && <FeedTourAddRows kinds={extras.addElements} />}
            {step.id === 'sectionTools' && <FeedTourBlockToolRows heightBar={extras.heightBar} />}
            {step.id === 'photos' && <FeedTourPhotoRows tools={photoTools} />}
            {step.id === 'themes' && extras.fontStyle && <FeedTourThemeRows />}
        </EditorTourOverlay>,
        document.body,
    );
}

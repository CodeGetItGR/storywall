'use client';

import { useTranslations } from 'next-intl';
import { createPortal } from 'react-dom';

import { EditorTourOverlay } from '@/components/saveMyDate/editor/tour/EditorTourOverlay';
import type { FeedModeSwitchTipState } from '@/hooks/useFeedModeSwitchTip';

// The Invitation | Social Feed switch, lit up once with the editor tour's card, to say what it does. Drawn on the
// body, above the feed's sticky header.
export function FeedModeSwitchTip({ tip }: { tip: FeedModeSwitchTipState }) {
    const t = useTranslations('FeedLayout');
    const { step } = tip;
    if (!step) return null;

    return createPortal(
        <EditorTourOverlay tour={tip} stepId={step.id} target={step.target} title={t('modeSwitchTip.title')} body={t('modeSwitchTip.body')} />,
        document.body,
    );
}

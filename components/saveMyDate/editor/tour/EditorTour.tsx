'use client';

import { useTranslations } from 'next-intl';

import { EditorTourOverlay } from '@/components/saveMyDate/editor/tour/EditorTourOverlay';
import { EditorTourToolRows } from '@/components/saveMyDate/editor/tour/EditorTourToolRows';
import type { EditorTourState } from '@/hooks/useEditorTour';

type EditorTourProps = { tour: EditorTourState };

// The editor tour over the editor: the rest is dimmed, the part a step talks about stays lit.
export function EditorTour({ tour }: EditorTourProps) {
    const t = useTranslations('InvitationEditor.tour');
    const { step } = tour;
    if (!step) return null;
    return (
        <EditorTourOverlay tour={tour} stepId={step.id} target={step.target} title={t(`${step.id}Title`)} body={t(`${step.id}Body`)}>
            {step.id === 'sectionTools' && <EditorTourToolRows />}
        </EditorTourOverlay>
    );
}

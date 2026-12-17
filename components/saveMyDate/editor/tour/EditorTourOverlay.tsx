'use client';

import { type ReactNode, useMemo } from 'react';

import { EditorTourCard } from '@/components/saveMyDate/editor/tour/EditorTourCard';
import { useTourCardPlacement } from '@/hooks/useTourCardPlacement';
import { useTourKeyboard } from '@/hooks/useTourKeyboard';
import { useTourSpotlight } from '@/hooks/useTourSpotlight';
import { spotlightRect } from '@/lib/invitation/editorTour';

// Where the tour is and how to move on: what EditorTourState gives, for any tour's steps.
export type TourProgress = {
    isOpen: boolean;
    index: number;
    total: number;
    isFirst: boolean;
    isLast: boolean;
    back: () => void;
    next: () => void;
    close: () => void;
};

type EditorTourOverlayProps = {
    tour: TourProgress;
    stepId: string;
    // What the step lights up; null keeps the card in the middle with nothing lit.
    target: string | null;
    title: string;
    body: string;
    children?: ReactNode;
};

// One tour step over an editor: the rest is dimmed, the part the step talks about stays lit.
export function EditorTourOverlay({ tour, stepId, target, title, body, children }: EditorTourOverlayProps) {
    const lit = useTourSpotlight(target);
    const spot = useMemo(() => (lit ? spotlightRect(lit, { width: window.innerWidth, height: window.innerHeight }) : null), [lit]);
    const { cardRef, placement } = useTourCardPlacement(spot, stepId);
    useTourKeyboard(cardRef, tour.isOpen, tour.close);

    return (
        // Covers the editor so nothing behind the tour reacts to a tap.
        <div className="fixed inset-0 z-80" data-editor-tour-overlay="">
            {/* Shade */}
            {spot ? (
                <div
                    aria-hidden="true"
                    style={spot}
                    className="pointer-events-none fixed rounded-[14px] shadow-[0_0_0_9999px_rgba(10,11,14,0.8),0_0_0_3px_rgba(255,255,255,0.95)] transition-[left,top,width,height] duration-200 motion-reduce:transition-none"
                />
            ) : (
                <div aria-hidden="true" className="fixed inset-0 bg-[rgba(10,11,14,0.8)]" />
            )}

            {/* Card */}
            <EditorTourCard
                cardRef={cardRef}
                placement={placement}
                stepKey={stepId}
                position={tour.index + 1}
                total={tour.total}
                title={title}
                body={body}
                isFirst={tour.isFirst}
                isLast={tour.isLast}
                onBack={tour.back}
                onNext={tour.next}
                onSkip={tour.close}
            >
                {children}
            </EditorTourCard>
        </div>
    );
}

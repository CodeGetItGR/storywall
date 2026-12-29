'use client';

import { DesignCurtain } from '@/components/designs/DesignCurtain';
import { playpenSans } from '@/components/designs/playpenFont';
import type { DrawnProof } from '@/components/designs/proof/loadProofDesign';
import { PROOF_EVENT, type ProofEvent } from '@/components/designs/proof/proofEvent';
import { ProofSections } from '@/components/designs/proof/ProofSections';
import { useBehindOpening } from '@/hooks/useBehindOpening';
import { useProofDrawing } from '@/hooks/useProofDrawing';
import type { DesignSectionName } from '@/lib/designs/contract';
import type { InvitationDocument } from '@/lib/invitation/document';

export type ProofProps = {
    design: DrawnProof;
    lang: 'el' | 'en';
    // The design's opening comes first, as for a guest who arrives.
    opening?: boolean;
    // A story is pictured without movement.
    still?: boolean;
    // The event, and the family saved in its invitation, to draw instead of the usual ones.
    event?: ProofEvent;
    start?: InvitationDocument;
    // Draw only these sections.
    sections?: readonly DesignSectionName[];
};

// The circus with a sample event, as a guest sees it. Nothing of the host's editing is imported here.
export function GuestProof({ design, lang, opening = false, still = false, event = PROOF_EVENT, start, sections }: ProofProps) {
    const { document, ctx, calm } = useProofDrawing(design, lang, still, event, start);
    const { fontFamily } = playpenSans.style;
    const { page, isWaiting, isOver, open, end } = useBehindOpening(opening && design.pack!.opening !== undefined);
    return (
        <>
            {/* The page, which takes the focus once the curtain is gone. Without a name all of it would be read then. */}
            <div ref={page} role="group" aria-label={event.title} className="outline-none">
                <ProofSections
                    design={design}
                    event={event}
                    document={document}
                    ctx={ctx}
                    lang={lang}
                    editing={false}
                    still={calm}
                    waiting={isWaiting}
                    only={sections}
                />
            </div>
            {/* The curtain */}
            {!isOver && (
                <DesignCurtain
                    pack={design.pack!}
                    urls={design.urls}
                    lang={lang}
                    title={event.title}
                    titleFont={fontFamily}
                    bodyFont={fontFamily}
                    still={calm}
                    onOpen={open}
                    onEnd={end}
                />
            )}
        </>
    );
}

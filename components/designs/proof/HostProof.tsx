'use client';

import { useCallback } from 'react';

import type { ProofProps } from '@/components/designs/proof/GuestProof';
import { PROOF_EVENT } from '@/components/designs/proof/proofEvent';
import { ProofSections } from '@/components/designs/proof/ProofSections';
import { InlineTextEditing } from '@/components/saveMyDate/editor/text/InlineTextEditing';
import { useProofDrawing } from '@/hooks/useProofDrawing';
import { designSectionFor } from '@/lib/designs/sectionFor';
import type { InvitationSection } from '@/lib/invitation/sections';

// The circus with a sample event while its host types in it.
export function HostProof({ design, lang, still = false, event = PROOF_EVENT, start, sections }: Omit<ProofProps, 'opening'>) {
    const { store, document, theme, ctx, calm } = useProofDrawing(design, lang, still, event, start);
    const { pack } = design;
    const hasOwnLook = useCallback(
        (section: InvitationSection) => {
            const name = designSectionFor(section);
            return name !== null && pack?.sections[name] !== undefined;
        },
        [pack],
    );
    return (
        <InlineTextEditing store={store} document={document} theme={theme} eventType={event.eventType} variant="feed" hasOwnLook={hasOwnLook}>
            <ProofSections
                design={design}
                event={event}
                document={document}
                ctx={ctx}
                lang={lang}
                editing
                still={calm}
                waiting={false}
                only={sections}
            />
        </InlineTextEditing>
    );
}

'use client';

import type { ProofProps } from '@/components/designs/proof/GuestProof';
import { PROOF_EVENT } from '@/components/designs/proof/proofEvent';
import { ProofSections } from '@/components/designs/proof/ProofSections';
import { InlineTextEditing } from '@/components/saveMyDate/editor/text/InlineTextEditing';
import { useProofDrawing } from '@/hooks/useProofDrawing';

// The circus with a sample event while its host types in it.
export function HostProof({ design, lang, still = false, event = PROOF_EVENT, start, sections }: Omit<ProofProps, 'opening'>) {
    const { store, document, theme, ctx, calm } = useProofDrawing(design, still, start);
    return (
        <InlineTextEditing store={store} document={document} theme={theme} eventType="BAPTISM" variant="feed">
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

'use client';

import { useMemo, useState } from 'react';
import { useStore } from 'zustand';

import type { ProofDesign } from '@/components/designs/proof/loadProofDesign';
import { proofDocument } from '@/components/designs/proof/proofDocument';
import { PROOF_EVENT, type ProofEvent } from '@/components/designs/proof/proofEvent';
import { ProofSections } from '@/components/designs/proof/ProofSections';
import { InlineTextEditing } from '@/components/saveMyDate/editor/text/InlineTextEditing';
import { useMediaQuery } from '@/hooks/useMediaQuery';
import type { DesignSectionName } from '@/lib/designs/contract';
import type { InvitationDocument } from '@/lib/invitation/document';
import { createInvitationEditorStore } from '@/lib/invitation/editorStore';
import { buildRenderContext } from '@/lib/invitation/render';
import type { ThemeDesign } from '@/lib/invitation/theme';

type DesignProofProps = {
    design: ProofDesign;
    lang: 'el' | 'en';
    editing?: boolean;
    // A story is pictured without movement.
    still?: boolean;
    // The event, and the family saved in its invitation, to draw instead of the usual ones.
    event?: ProofEvent;
    start?: InvitationDocument;
    // Draw only these sections.
    sections?: readonly DesignSectionName[];
};

const noMedia = () => undefined;

function themeOf({ pack }: ProofDesign): ThemeDesign {
    const plain = { mode: 'cover' as const, stableRepeat: false };
    const { text, primary, secondary, buttonBg, buttonText } = pack!.colors;
    return {
        backgrounds: { top: plain, content: plain, extra: plain },
        art: {},
        colors: { text, primary, secondary, buttonBg, buttonText },
        fonts: pack!.fonts,
        autoTextContrast: true,
        photoShape: 'rounded',
        textAnimation: 'none',
        elements: [],
        frames: [],
        transitions: [],
    };
}

// The circus drawn by its design with a sample event, for guests or while the host types. Only for the proof's story and page.
export function DesignProof({ design, lang, editing = false, still = false, event = PROOF_EVENT, start, sections }: DesignProofProps) {
    const [store] = useState(() => createInvitationEditorStore(start ?? proofDocument()));
    const document = useStore(store, (state) => state.document);
    // Followed while the page is open. framer-motion's own hook reads it once.
    const calm = useMediaQuery('(prefers-reduced-motion: reduce)') || still;
    const theme = useMemo(() => themeOf(design), [design]);
    const ctx = useMemo(() => buildRenderContext(document, theme, noMedia), [document, theme]);
    const shown = { design, event, document, ctx, lang, editing, still: calm, only: sections };
    const sheets = <ProofSections {...shown} />;
    if (!editing) return sheets;
    return (
        <InlineTextEditing store={store} document={document} theme={theme} eventType="BAPTISM" variant="feed">
            {sheets}
        </InlineTextEditing>
    );
}

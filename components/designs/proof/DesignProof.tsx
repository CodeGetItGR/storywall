'use client';

import { useMemo, useState } from 'react';
import { useStore } from 'zustand';

import type { ProofDesign } from '@/components/designs/proof/loadProofDesign';
import { ProofCurtain } from '@/components/designs/proof/ProofCurtain';
import { proofDocument } from '@/components/designs/proof/proofDocument';
import { PROOF_EVENT, type ProofEvent } from '@/components/designs/proof/proofEvent';
import { ProofSections } from '@/components/designs/proof/ProofSections';
import { InlineTextEditing } from '@/components/saveMyDate/editor/text/InlineTextEditing';
import { useBehindOpening } from '@/hooks/useBehindOpening';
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
export function DesignProof({
    design,
    lang,
    editing = false,
    opening = false,
    still = false,
    event = PROOF_EVENT,
    start,
    sections,
}: DesignProofProps) {
    const [store] = useState(() => createInvitationEditorStore(start ?? proofDocument()));
    const document = useStore(store, (state) => state.document);
    // Followed while the page is open. framer-motion's own hook reads it once.
    const calm = useMediaQuery('(prefers-reduced-motion: reduce)') || still;
    const theme = useMemo(() => themeOf(design), [design]);
    const ctx = useMemo(() => buildRenderContext(document, theme, noMedia), [document, theme]);
    const { page, isWaiting, isOver, open, end } = useBehindOpening(opening && !editing && design.pack!.opening !== undefined);
    const shown = { design, event, document, ctx, lang, editing, still: calm, waiting: isWaiting, only: sections };
    const sheets = <ProofSections {...shown} />;
    if (!editing)
        return (
            <>
                {/* The page, which takes the focus once the curtain is gone. Without a name all of it would be read then. */}
                <div ref={page} role="group" aria-label={event.title} className="outline-none">
                    {sheets}
                </div>
                {/* The curtain */}
                {!isOver && <ProofCurtain design={design} lang={lang} title={event.title} still={calm} onOpen={open} onEnd={end} />}
            </>
        );
    return (
        <InlineTextEditing store={store} document={document} theme={theme} eventType="BAPTISM" variant="feed">
            {sheets}
        </InlineTextEditing>
    );
}

import { useMemo, useState } from 'react';
import { useStore } from 'zustand';

import type { ProofDesign } from '@/components/designs/proof/loadProofDesign';
import { proofDocument } from '@/components/designs/proof/proofDocument';
import { useMediaQuery } from '@/hooks/useMediaQuery';
import type { InvitationDocument } from '@/lib/invitation/document';
import { createInvitationEditorStore } from '@/lib/invitation/editorStore';
import { buildRenderContext } from '@/lib/invitation/render';
import type { ThemeDesign } from '@/lib/invitation/theme';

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

// What the trial design is drawn with, for a guest and for a host: the family's document and whether movement is off.
export function useProofDrawing(design: ProofDesign, still: boolean, start?: InvitationDocument) {
    const [store] = useState(() => createInvitationEditorStore(start ?? proofDocument()));
    const document = useStore(store, (state) => state.document);
    // Followed while the page is open. framer-motion's own hook reads it once.
    const calm = useMediaQuery('(prefers-reduced-motion: reduce)') || still;
    const theme = useMemo(() => themeOf(design), [design]);
    const ctx = useMemo(() => buildRenderContext(document, theme, noMedia), [document, theme]);
    return { store, document, theme, ctx, calm };
}

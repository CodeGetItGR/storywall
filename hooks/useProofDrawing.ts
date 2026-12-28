import { useMemo, useState } from 'react';
import { useStore } from 'zustand';

import type { ProofDesign } from '@/components/designs/proof/loadProofDesign';
import { proofDocument } from '@/components/designs/proof/proofDocument';
import { useMediaQuery } from '@/hooks/useMediaQuery';
import { designTheme } from '@/lib/designs/designTheme';
import type { InvitationDocument } from '@/lib/invitation/document';
import { createInvitationEditorStore } from '@/lib/invitation/editorStore';
import { buildRenderContext } from '@/lib/invitation/render';

const noMedia = () => undefined;

// What the trial design is drawn with, for a guest and for a host: the family's document and whether movement is off.
export function useProofDrawing(design: ProofDesign, still: boolean, start?: InvitationDocument) {
    const [store] = useState(() => createInvitationEditorStore(start ?? proofDocument()));
    const document = useStore(store, (state) => state.document);
    // Followed while the page is open. framer-motion's own hook reads it once.
    const calm = useMediaQuery('(prefers-reduced-motion: reduce)') || still;
    const theme = useMemo(() => designTheme(design.pack!), [design]);
    const ctx = useMemo(() => buildRenderContext(document, theme, noMedia), [document, theme]);
    return { store, document, theme, ctx, calm };
}

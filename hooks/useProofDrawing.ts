import { useMemo, useState } from 'react';
import { useStore } from 'zustand';

import type { DrawnProof } from '@/components/designs/proof/loadProofDesign';
import { proofDocument } from '@/components/designs/proof/proofDocument';
import type { ProofEvent } from '@/components/designs/proof/proofEvent';
import { useMediaQuery } from '@/hooks/useMediaQuery';
import { designTheme } from '@/lib/designs/designTheme';
import { designThemeLook } from '@/lib/feedThemeLook';
import type { InvitationDocument } from '@/lib/invitation/document';
import { createInvitationEditorStore } from '@/lib/invitation/editorStore';
import { INVITATION_LABELS } from '@/lib/invitation/labels';
import { buildRenderContext, onPageBackdrop } from '@/lib/invitation/render';

// What the trial design is drawn with, for a guest and for a host: the family's document and whether movement is off.
export function useProofDrawing(design: DrawnProof, lang: 'el' | 'en', still: boolean, { photos }: ProofEvent, start?: InvitationDocument) {
    const [store] = useState(() => createInvitationEditorStore(start ?? proofDocument()));
    const document = useStore(store, (state) => state.document);
    // Followed while the page is open. framer-motion's own hook reads it once.
    const calm = useMediaQuery('(prefers-reduced-motion: reduce)') || still;
    const theme = useMemo(() => designTheme(design.pack!), [design]);
    // What the app draws itself stands on the page, with no background of its own (useFeedTop), and is written in the
    // language the admin looks at.
    const ctx = useMemo(() => {
        const { page } = design.pack!.colors;
        // The sample event's photos. A design's own pictures aren't asked for here.
        const photoUrl = (id: string) => photos.find((photo) => photo.id === id)?.url;
        const drawn = onPageBackdrop(buildRenderContext(document, theme, photoUrl), page);
        return { ...drawn, ...designThemeLook(page), labels: INVITATION_LABELS[lang] };
    }, [design, document, lang, photos, theme]);
    return { store, document, theme, ctx, calm };
}

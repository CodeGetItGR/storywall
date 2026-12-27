'use client';

import { useMemo, useState } from 'react';
import { useStore } from 'zustand';

import { DesignRoot } from '@/components/designs/DesignRoot';
import { DesignSection } from '@/components/designs/DesignSection';
import type { ProofDesign } from '@/components/designs/proof/loadProofDesign';
import { proofDocument } from '@/components/designs/proof/proofDocument';
import { proofFont } from '@/components/designs/proof/proofFont';
import { InlineTextEditing } from '@/components/saveMyDate/editor/text/InlineTextEditing';
import { useDrawnVersion } from '@/hooks/useDrawnVersion';
import { useEditableRenderContext } from '@/hooks/useEditableRenderContext';
import { useMediaQuery } from '@/hooks/useMediaQuery';
import { DESIGN_SECTION_OF, peopleValues } from '@/lib/designs/values/people';
import type { DesignedSection } from '@/lib/designs/values/types';
import type { InvitationDocument } from '@/lib/invitation/document';
import { createInvitationEditorStore } from '@/lib/invitation/editorStore';
import { buildRenderContext, type RenderContext } from '@/lib/invitation/render';
import type { ThemeDesign } from '@/lib/invitation/theme';

type DesignProofProps = {
    design: ProofDesign;
    lang: 'el' | 'en';
    editing?: boolean;
    // A story is pictured without movement.
    still?: boolean;
    // The event to draw instead of the usual one.
    start?: InvitationDocument;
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

type SheetsProps = { design: ProofDesign; document: InvitationDocument; ctx: RenderContext; lang: 'el' | 'en'; editing: boolean; still: boolean };

function Sheets({ design, document, ctx: plain, lang, editing, still }: SheetsProps) {
    const ctx = useEditableRenderContext(plain);
    const { pack, urls } = useDrawnVersion(design.pack!, design.urls);
    const sections = document.sections.filter(
        (section): section is DesignedSection => section.type === 'parentsPhoto' || section.type === 'godparents',
    );
    return (
        <DesignRoot
            pack={pack}
            urls={urls}
            titleFont={proofFont.style.fontFamily}
            bodyFont={proofFont.style.fontFamily}
            still={still}
            editing={editing}
        >
            {sections.map((section) => {
                const name = DESIGN_SECTION_OF[section.type];
                return (
                    <DesignSection
                        key={section.id}
                        pack={pack}
                        urls={urls}
                        name={name}
                        id={section.id}
                        values={peopleValues(section, pack.texts[name] ?? {}, lang, editing)}
                        section={section}
                        lang={lang}
                        ctx={ctx}
                    />
                );
            })}
        </DesignRoot>
    );
}

// The circus's troupe drawn by its design, for guests or while the host types. Only for the proof's story and page.
export function DesignProof({ design, lang, editing = false, still = false, start }: DesignProofProps) {
    const [store] = useState(() => createInvitationEditorStore(start ?? proofDocument()));
    const document = useStore(store, (state) => state.document);
    // Followed while the page is open. framer-motion's own hook reads it once.
    const calm = useMediaQuery('(prefers-reduced-motion: reduce)') || still;
    const theme = useMemo(() => themeOf(design), [design]);
    const ctx = useMemo(() => buildRenderContext(document, theme, noMedia), [document, theme]);
    const sheets = <Sheets design={design} document={document} ctx={ctx} lang={lang} editing={editing} still={calm} />;
    if (!editing) return sheets;
    return (
        <InlineTextEditing store={store} document={document} theme={theme} eventType="BAPTISM" variant="feed">
            {sheets}
        </InlineTextEditing>
    );
}

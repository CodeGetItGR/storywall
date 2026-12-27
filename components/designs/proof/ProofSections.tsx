import { DesignRoot } from '@/components/designs/DesignRoot';
import { DesignSection } from '@/components/designs/DesignSection';
import type { DesignParts } from '@/components/designs/parts/parts';
import { RsvpLinkPart } from '@/components/designs/parts/RsvpLinkPart';
import type { ProofDesign } from '@/components/designs/proof/loadProofDesign';
import type { ProofEvent } from '@/components/designs/proof/proofEvent';
import { proofFont } from '@/components/designs/proof/proofFont';
import { PROOF_WORDS } from '@/components/designs/proof/proofWords';
import { useDrawnVersion } from '@/hooks/useDrawnVersion';
import { useEditableRenderContext } from '@/hooks/useEditableRenderContext';
import { DESIGN_SECTIONS, type DesignSectionName } from '@/lib/designs/contract';
import type { DesignWords } from '@/lib/designs/format';
import { coverValues } from '@/lib/designs/values/cover';
import { peopleValues } from '@/lib/designs/values/people';
import type { DesignedSection, DesignValues } from '@/lib/designs/values/types';
import { ownTexts } from '@/lib/designs/values/words';
import type { InvitationDocument } from '@/lib/invitation/document';
import type { RenderContext } from '@/lib/invitation/render';

type Shown = {
    // The design's own words for the section.
    words: Record<string, DesignWords>;
    lang: 'el' | 'en';
    event: ProofEvent;
    document: InvitationDocument;
    editing: boolean;
};
// What one section gets from the event: what stands in its places, what the app draws in it, and the saved section
// when a host can type in it.
type Filling = { values: DesignValues; parts?: DesignParts; section?: DesignedSection };

const family =
    (type: DesignedSection['type']) =>
    ({ words, lang, document, editing }: Shown): Filling | undefined => {
        const section = document.sections.find((one): one is DesignedSection => one.type === type);
        return section && { values: peopleValues(section, words, lang, editing), section };
    };

// One line for each section the trial can draw.
const FILLINGS: Partial<Record<DesignSectionName, (shown: Shown) => Filling | undefined>> = {
    cover: ({ words, lang, event }) => ({
        values: coverValues({ ...event, timeZone: event.timezone, place: event.location.name }, words, lang),
        parts: { 'rsvp-link': () => <RsvpLinkPart label={PROOF_WORDS.reply[lang]} /> },
    }),
    invitation: ({ words, lang, event }) => ({ values: { texts: { ...ownTexts(words, lang), text: { shown: event.poem } }, items: [] } }),
    parents: family('parentsPhoto'),
    godparents: family('godparents'),
};

type ProofSectionsProps = {
    design: ProofDesign;
    event: ProofEvent;
    document: InvitationDocument;
    ctx: RenderContext;
    lang: 'el' | 'en';
    editing: boolean;
    still: boolean;
    // Only these, for a story of one part of the page.
    only?: readonly DesignSectionName[];
};

// The event's sections, in the designer's order.
export function ProofSections({ design, event, document, ctx: plain, lang, editing, still, only = DESIGN_SECTIONS }: ProofSectionsProps) {
    const ctx = useEditableRenderContext(plain);
    const { pack, urls } = useDrawnVersion(design.pack!, design.urls);
    const { fontFamily } = proofFont.style;
    return (
        <DesignRoot pack={pack} urls={urls} titleFont={fontFamily} bodyFont={fontFamily} still={still} editing={editing}>
            {DESIGN_SECTIONS.filter((name) => only.includes(name)).map((name) => {
                const filling = FILLINGS[name]?.({ words: pack.texts[name] ?? {}, lang, event, document, editing });
                if (!filling) return null;
                const id = filling.section?.id ?? name;
                return <DesignSection key={id} pack={pack} urls={urls} name={name} id={id} lang={lang} ctx={ctx} {...filling} />;
            })}
        </DesignRoot>
    );
}

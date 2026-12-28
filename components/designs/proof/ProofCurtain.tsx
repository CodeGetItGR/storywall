import { CurtainOpening } from '@/components/designs/CurtainOpening';
import type { ProofDesign } from '@/components/designs/proof/loadProofDesign';
import { proofFont } from '@/components/designs/proof/proofFont';
import { PROOF_WORDS } from '@/components/designs/proof/proofWords';
import { lookVars } from '@/lib/designs/styles';

type ProofCurtainProps = {
    design: ProofDesign;
    lang: 'el' | 'en';
    title: string;
    still: boolean;
    onOpen: () => void;
    onEnd: () => void;
};

// The trial design's own curtain, in its fonts and colours.
export function ProofCurtain({ design: { pack, urls }, lang, title, still, onOpen, onEnd }: ProofCurtainProps) {
    const { opening, sections } = pack!;
    if (!opening) return null;
    const { fontFamily } = proofFont.style;
    const { curtain, trim } = opening.pictures;
    return (
        <div style={lookVars(pack!, fontFamily, fontFamily)}>
            <CurtainOpening
                curtain={urls[curtain]}
                trim={trim && urls[trim]}
                lang={lang}
                title={title}
                text={opening.text?.[lang]}
                hint={PROOF_WORDS.hint[lang]}
                skip={PROOF_WORDS.skip[lang]}
                still={still}
                dust={sections.cover?.marks?.burst === 'dust'}
                onOpen={onOpen}
                onEnd={onEnd}
            />
        </div>
    );
}

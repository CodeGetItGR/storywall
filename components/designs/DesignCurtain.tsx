import { CurtainOpening } from '@/components/designs/CurtainOpening';
import { useDesignWords } from '@/hooks/useDesignWords';
import type { DesignPack } from '@/lib/designs/format';
import { lookVars } from '@/lib/designs/styles';

type DesignCurtainProps = {
    pack: DesignPack;
    urls: Readonly<Record<string, string>>;
    lang: 'el' | 'en';
    // The event's.
    title: string;
    titleFont: string;
    bodyFont: string;
    still: boolean;
    onOpen: () => void;
    onEnd: () => void;
};

// A design's own curtain, in its fonts and colours.
export function DesignCurtain({ pack, urls, lang, title, titleFont, bodyFont, still, onOpen, onEnd }: DesignCurtainProps) {
    const { openHint, skip } = useDesignWords();
    const { opening, sections } = pack;
    if (!opening) return null;
    const { curtain, trim } = opening.pictures;
    return (
        <div style={lookVars(pack, titleFont, bodyFont)}>
            <CurtainOpening
                curtain={urls[curtain]}
                trim={trim && urls[trim]}
                lang={lang}
                title={title}
                text={opening.text?.[lang]}
                hint={openHint}
                skip={skip}
                still={still}
                dust={sections.cover?.marks?.burst === 'dust'}
                onOpen={onOpen}
                onEnd={onEnd}
            />
        </div>
    );
}

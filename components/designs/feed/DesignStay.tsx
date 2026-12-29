import { DesignSection } from '@/components/designs/DesignSection';
import type { SavedDrawing } from '@/components/designs/feed/feedDrawing';
import { hasStayLinks, StayLinksPart } from '@/components/designs/parts/StayLinksPart';
import { stayValues } from '@/lib/designs/values/stay';

// The places to stay, each with the ways to reach it.
export function DesignStay({ section, base, words, ctx, isHost }: SavedDrawing<'accommodation'>) {
    const links = (item?: { id: string }) => {
        const stay = section.data.items.find(({ id }) => id === item?.id);
        return stay && (isHost || hasStayLinks(stay)) && <StayLinksPart section={section} stay={stay} ctx={ctx} />;
    };
    return <DesignSection {...base} values={stayValues(section, words, base.lang, isHost)} parts={{ links }} />;
}

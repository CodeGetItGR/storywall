import { DesignPlain } from '@/components/designs/feed/DesignPlain';
import { FeedLook } from '@/components/feed/layout/FeedLook';
import { InvitationSection } from '@/components/saveMyDate/invitation/InvitationSection';
import type { DesignPack } from '@/lib/designs/format';
import type { RenderContext } from '@/lib/invitation/render';
import type { InvitationSection as Section } from '@/lib/invitation/sections';

type PlainSheetProps = { section: Section; pack: DesignPack; urls: Readonly<Record<string, string>>; lang: 'el' | 'en'; ctx: RenderContext };

// A section the design has no look for, on the sheet it has for those.
export function PlainSheet({ section, pack, urls, lang, ctx }: PlainSheetProps) {
    if (!pack.sections.plain) return null;
    return (
        <DesignPlain pack={pack} urls={urls} lang={lang}>
            <FeedLook ctx={ctx} lang={lang} fontFaces="">
                <InvitationSection section={section} index={1} ctx={ctx} />
            </FeedLook>
        </DesignPlain>
    );
}

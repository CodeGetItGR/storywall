import type { ReactNode } from 'react';

import { DesignPlain } from '@/components/designs/feed/DesignPlain';
import { FeedLook } from '@/components/feed/layout/FeedLook';
import type { FeedTopView } from '@/hooks/useFeedTop';
import type { DesignPack } from '@/lib/designs/format';

type AppSectionProps = {
    view: Pick<FeedTopView, 'ctx' | 'lang'>;
    // For a section of the invitation: it stands on the design's own sheet, when it has one for them.
    design?: { pack: DesignPack; urls: Readonly<Record<string, string>> };
    children: ReactNode;
};

// What the app draws itself between a design's sections, such as one the design has no look for: as on any other theme, in
// the design's colours and fonts. Without a sheet of the design's, the empty end every section of a design has is around
// it, because the next one lies over that (design.css).
export function AppSection({ view: { ctx, lang }, design, children }: AppSectionProps) {
    const look = (
        <FeedLook ctx={ctx} lang={lang} fontFaces="">
            {children}
        </FeedLook>
    );
    if (!design?.pack.sections.plain) return <div className="dz_between">{look}</div>;
    return (
        <DesignPlain {...design} lang={lang === 'en' ? 'en' : 'el'}>
            {look}
        </DesignPlain>
    );
}

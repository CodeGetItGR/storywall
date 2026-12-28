import type { ReactNode } from 'react';

import { FeedLook } from '@/components/feed/layout/FeedLook';
import type { FeedTopView } from '@/hooks/useFeedTop';

type AppSectionProps = { view: Pick<FeedTopView, 'ctx' | 'lang'>; children: ReactNode };

// What the app draws itself between a design's sections, such as one the design has no look for: as on any other theme, in
// the design's colours and fonts. The empty end every section of a design has is around it, because the next one lies over
// that (design.css).
export function AppSection({ view: { ctx, lang }, children }: AppSectionProps) {
    return (
        <div className="dz_between">
            <FeedLook ctx={ctx} lang={lang} fontFaces="">
                {children}
            </FeedLook>
        </div>
    );
}

import type { ReactNode } from 'react';

import { SiteGradient } from '@/components/site/shared/SiteSectionHead';

// The tags the home page's texts carry: bold, coloured, and line breaks for one width or both.
export const HOME_RICH = {
    b: (chunks: ReactNode) => <b className="font-bold">{chunks}</b>,
    br: () => <br />,
    d: () => <br className="max-[900px]:hidden" />,
    g: (chunks: ReactNode) => <SiteGradient>{chunks}</SiteGradient>,
    p: () => <br className="min-[901px]:hidden" />,
    n: (chunks: ReactNode) => <span className="max-[900px]:whitespace-nowrap">{chunks}</span>,
};

// The same, with breaks only on a computer: on a phone the words run on.
export const HOME_RICH_WIDE = { ...HOME_RICH, br: HOME_RICH.d };

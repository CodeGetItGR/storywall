import type { ReactNode } from 'react';

import { SiteButton } from '@/components/site/shared/SiteButton';

type MoreLineProps = {
    children: ReactNode;
    // The product's own page. Null until it is open: then there is no button.
    href: string | null;
    more: string;
};

// What the plans include, and the way to the page that says more.
export function MoreLine({ children, href, more }: MoreLineProps) {
    return (
        <div className="mx-5 mt-9.5 mb-0 flex flex-col flex-wrap items-center justify-center gap-4.5 text-center text-[17px] text-[#444] min-[901px]:mx-0 min-[901px]:mt-7.5 min-[901px]:mb-0 min-[901px]:flex-row min-[901px]:gap-x-4.5 min-[901px]:gap-y-3 min-[901px]:text-left">
            <p>{children}</p>
            {href && (
                <SiteButton
                    arrow
                    className="shadow-[0_4px_18px_-6px_rgba(0,0,0,.2)] min-[901px]:shadow-[0_4px_18px_-6px_rgba(0,0,0,.2)]"
                    href={href}
                    size="product"
                    variant="secondary"
                >
                    {more}
                </SiteButton>
            )}
        </div>
    );
}

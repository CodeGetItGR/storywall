import { Children, type ReactNode } from 'react';

import { SITE_GRADIENT_TEXT, SITE_SERIF } from '@/components/site/shared/siteStyles';
import { cn } from '@/lib/utils';

// The coral-to-gold words of a heading. `block` puts them on a line of their own.
export function SiteGradient({ block = false, children, className }: { block?: boolean; children: ReactNode; className?: string }) {
    return <span className={cn(SITE_GRADIENT_TEXT, block && 'block', className)}>{children}</span>;
}

// A heading of two sentences, plain and coloured, that breaks between them first. Each one is a block in the line: with
// only the coloured one so, Firefox breaks the plain one after its first word.
export function SiteHeadingParts({ children }: { children: ReactNode }) {
    return Children.map(children, (part) =>
        typeof part === 'string' ? (
            <>
                <span className="inline-block">{part.trim()}</span>{' '}
            </>
        ) : (
            part
        ),
    );
}

type SiteSectionHeadProps = {
    className?: string;
    eyebrow?: ReactNode;
    intro?: ReactNode;
    // The boards' two scales: the home page's, and the larger one of the product pages.
    size: 'home' | 'product';
    title: ReactNode;
};

// A section's centred opening: small line, heading, one sentence.
export function SiteSectionHead({ className, eyebrow, intro, size, title }: SiteSectionHeadProps) {
    const isHome = size === 'home';

    return (
        <div className={cn('text-center', isHome ? 'mb-8.5' : 'mx-auto mb-7 max-w-180 px-5 min-[901px]:mb-10 min-[901px]:px-0', className)}>
            {eyebrow && <p className={cn('tracking-[.02em] uppercase', isHome ? 'text-[15px] text-[#444]' : 'text-[12px]')}>{eyebrow}</p>}
            <h2
                className={cn(
                    SITE_SERIF,
                    'font-normal text-balance',
                    isHome
                        ? 'mt-3 mb-2 text-[32px] leading-[1.15] min-[901px]:text-[clamp(30px,3.6vw,42px)]'
                        : 'mb-4 text-[38px] leading-[1.08] tracking-[-.01em] min-[901px]:text-[clamp(36px,4.4vw,56px)]',
                )}
            >
                {title}
            </h2>
            {intro && (
                <p
                    className={cn(
                        'text-[#444]',
                        isHome ? 'px-2.5 text-[15px] min-[901px]:px-0' : 'mx-auto max-w-145 text-[17px] text-pretty min-[901px]:text-[18px]',
                    )}
                >
                    {intro}
                </p>
            )}
        </div>
    );
}

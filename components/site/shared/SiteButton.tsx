import { cva, type VariantProps } from 'class-variance-authority';
import type { ComponentProps } from 'react';

import { SiteAnchor } from '@/components/site/shared/SiteAnchor';
import { SITE_FOCUS } from '@/components/site/shared/siteStyles';
import { cn } from '@/lib/utils';

// Sizes are the boards': `nav` in the header, `home` on the home page, `product` on the other pages.
const siteButton = cva(
    cn(
        'relative inline-flex items-center justify-center rounded-full font-bold whitespace-nowrap transition-[translate,box-shadow] duration-150 hover:-translate-y-px motion-reduce:transition-none',
        SITE_FOCUS,
    ),
    {
        variants: {
            variant: {
                primary:
                    'bg-[linear-gradient(90deg,#f26a70_0%,#f8935c_45%,#ffc843_100%)] text-white uppercase shadow-[0_6px_16px_-8px_rgba(242,108,110,.8)] min-[901px]:bg-[linear-gradient(90deg,#f26c6e,#ffc644)]',
                secondary: 'bg-white text-[#141414] min-[901px]:shadow-[0_2px_10px_-4px_rgba(0,0,0,.12)]',
            },
            size: {
                // Small on a phone: the invisible edge makes it 46px tall to the finger.
                nav: "h-8.5 gap-1 px-3.5 text-[12px] leading-none before:absolute before:inset-x-0 before:-inset-y-1.5 before:content-[''] min-[901px]:h-9 min-[901px]:gap-1.5 min-[1061px]:px-5",
                home: 'h-12 gap-1 px-5.5 text-[14px] leading-none min-[901px]:h-10.5 min-[901px]:gap-1.5 min-[901px]:text-[13px]',
                product: 'h-11 gap-1.5 px-4.5 text-[12.5px] leading-none uppercase min-[901px]:h-11.5 min-[901px]:px-6 min-[901px]:text-[13.5px]',
            },
        },
    },
);

type SiteButtonProps = ComponentProps<'a'> &
    Required<VariantProps<typeof siteButton>> & {
        // The ">" after the words.
        arrow?: boolean;
        href: string;
        spark?: boolean;
    };

export function SiteButton({ arrow = false, children, className, size, spark = false, variant, ...props }: SiteButtonProps) {
    return (
        <SiteAnchor className={cn(siteButton({ size, variant }), className)} {...props}>
            {spark && (
                <svg aria-hidden="true" className="size-3.75 shrink-0" fill="currentColor" viewBox="0 0 24 24">
                    <path d="M10 2l1.8 5.6L17.5 9l-5.7 1.6L10 16l-1.8-5.4L2.5 9l5.7-1.4z" />
                    <path d="M19 13l.9 2.4 2.3.8-2.3.8L19 19.5l-.9-2.5-2.3-.8 2.3-.8z" opacity=".85" />
                </svg>
            )}
            {children}
            {arrow && (
                <span aria-hidden="true" className="font-normal opacity-80">
                    &gt;
                </span>
            )}
        </SiteAnchor>
    );
}

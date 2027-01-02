import Image from 'next/image';

import { AppLink } from '@/components/ui/AppLink';
import { cn } from '@/lib/utils';

type FeedGiftButtonProps = {
    href: string;
    // The gift list's name, which is also the icon's alt.
    name: string;
    className?: string;
};

// The feed's round gift button, on the banner or in a Graduation event's date and place row.
export function FeedGiftButton({ href, name, className }: FeedGiftButtonProps) {
    return (
        <AppLink
            href={href}
            className={cn(
                'inline-flex h-9 w-9 items-center justify-center rounded-full bg-background/92 text-ink shadow-[0_8px_22px_rgba(36,31,26,0.18)] transition-transform hover:-translate-y-0.5',
                className,
            )}
        >
            <Image src="/icons/present.svg" alt={name} width={22} height={22} className="h-5 w-5" unoptimized />
        </AppLink>
    );
}

import type { LucideIcon } from 'lucide-react';

import { cn } from '@/lib/utils';

// Makes any wash under it a little lighter, on a light and on a dark page.
const LIGHTER = 'bg-linear-to-b from-white/40 to-white/40';

// A sign on a light coloured rounded box: the feed's quick actions. WashCardIcon is the version with a paper card.
// Decoration only: its button names the thing.
export function WashIcon({ icon: Icon, wash, ink }: { icon: LucideIcon; wash: string; ink: string }) {
    return (
        <span aria-hidden="true" className={cn('flex size-10 shrink-0 items-center justify-center rounded-[0.75rem]', LIGHTER, wash)}>
            <Icon className={cn('size-5.5', ink)} strokeWidth={2.25} />
        </span>
    );
}

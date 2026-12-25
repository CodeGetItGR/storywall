import type { CSSProperties } from 'react';

import type { OpeningLook } from '@/lib/openings/openingLook';
import { cn } from '@/lib/utils';

type OpeningHintProps = { look: OpeningLook; top: number; children: string | null; className?: string };

// "Tap to open", on the opening's own paper so it reads on any background.
export function OpeningHint({ look, top, children, className }: OpeningHintProps) {
    if (!children) return null;
    return (
        <div data-part="hint" className="absolute inset-x-0 flex justify-center px-4" style={{ top }}>
            <p
                className={cn('rounded-full px-3.5 py-1 text-center text-base/snug', className)}
                style={{ background: look.paper, color: look.ink, '--opening-paper': look.paper } as CSSProperties}
            >
                {children}
            </p>
        </div>
    );
}

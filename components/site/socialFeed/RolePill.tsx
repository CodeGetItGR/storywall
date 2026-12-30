import type { ReactNode } from 'react';

import { cn } from '@/lib/utils';

// Who a guest is to the couple, beside their name.
export function RolePill({ children, className }: { children: ReactNode; className?: string }) {
    return (
        <span
            className={cn(
                'ml-1.75 inline-block rounded-full bg-[#fbeee6] px-2.25 py-0.75 text-[11.5px] leading-[1.2] font-semibold whitespace-nowrap text-[#7d5a45]',
                className,
            )}
        >
            {children}
        </span>
    );
}

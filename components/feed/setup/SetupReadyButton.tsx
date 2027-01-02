'use client';

import type { ButtonHTMLAttributes } from 'react';

import { cn } from '@/lib/utils';

type SetupReadyButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
    // The one that comes first, which takes the focus as the screen shows.
    main?: boolean;
};

// A button of the setup wizard's last screen.
export function SetupReadyButton({ main = false, className, ...button }: SetupReadyButtonProps) {
    return (
        <button
            type="button"
            {...button}
            data-setup-main={main ? '' : undefined}
            className={cn(
                'inline-flex min-h-13.5 w-full items-center justify-center gap-2 rounded-full px-8.5 text-[17px] font-bold text-ink focus-ring transition-transform active:scale-[0.985] disabled:opacity-60 lg:w-auto',
                main ? 'bg-[linear-gradient(120deg,#ff8fb3,#ff9a7d_55%,#ffc27a)]' : 'border-[1.5px] border-[#e4dfda] bg-white',
                className,
            )}
        />
    );
}

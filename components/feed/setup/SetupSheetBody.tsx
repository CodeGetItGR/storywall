'use client';

import './setupTyping.css';

import { ChevronDown } from 'lucide-react';
import { useTranslations } from 'next-intl';
import type { ReactNode } from 'react';

import { useInvitationSetupMoreBelow } from '@/hooks/useInvitationSetupMoreBelow';
import { cn } from '@/lib/utils';

// What the sheet asks, scrolling under the bar. While there is more below, it fades out there and an arrow says so.
// isTyping: only the field being typed in shows (setupTyping.css).
export function SetupSheetBody({ isTyping, children }: { isTyping: boolean; children: ReactNode }) {
    const t = useTranslations('ManagePage.qr.stats');
    const { ref, below, scrollDown } = useInvitationSetupMoreBelow();

    return (
        <>
            <div
                ref={ref}
                data-setup-body=""
                data-setup-typing={isTyping ? '' : undefined}
                className="-mx-1 mt-3 min-h-0 flex-1 scroll-pb-28 [scrollbar-width:none] overflow-y-auto overscroll-contain px-1 pt-1 lg:flex-none lg:shrink"
            >
                <div className="pb-[calc(env(safe-area-inset-bottom,0px)+5.75rem)]">{children}</div>
            </div>

            {/* More below */}
            <div
                className={cn(
                    'pointer-events-none absolute inset-x-0 bottom-0 z-10 h-37.5 bg-linear-to-b from-white/0 to-white to-24% transition-opacity duration-200',
                    below ? 'opacity-100' : 'opacity-0',
                    isTyping && 'hidden',
                )}
            >
                <button
                    type="button"
                    tabIndex={-1}
                    onClick={scrollDown}
                    aria-label={t('seeMore')}
                    aria-hidden={!below}
                    className={cn(
                        'absolute top-9 left-1/2 grid size-8.5 -translate-x-1/2 place-items-center rounded-full bg-white text-ink shadow-[0_2px_10px_rgba(0,0,0,0.18)]',
                        below && 'pointer-events-auto motion-safe:animate-[bounce_1.1s_ease-in-out_2]',
                    )}
                >
                    <ChevronDown className="size-5" aria-hidden="true" />
                </button>
            </div>
        </>
    );
}

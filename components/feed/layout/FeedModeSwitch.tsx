'use client';

import { Images, type LucideIcon, Mail } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useCallback } from 'react';

import type { FeedMode } from '@/lib/feedMode';
import { cn } from '@/lib/utils';

type FeedModeSwitchProps = {
    mode: FeedMode;
    onSelect: (mode: FeedMode) => void;
    className?: string;
};

// The Invitation | Social Feed pill (look A1): two halves with an icon each, coral under the chosen one.
// 36 px tall; each half is 30 px to look at and 40 px to tap. Phones (under 640 px) show the icons alone, 40 px wide each,
// so the full logo fits beside it; the words stay as each half's name and hover text (owner, 2026-12-18).
export function FeedModeSwitch({ mode, onSelect, className }: FeedModeSwitchProps) {
    const half = { mode, onSelect };

    return (
        <div
            data-feed-mode-switch=""
            className={cn(
                'relative inline-grid h-9 content-center items-center rounded-full bg-white p-[3px] font-sans shadow-[0_6px_20px_rgba(0,0,0,0.14)]',
                'grid-cols-2',
                // The pill is white on every page, so its text keeps the app's own colours in the right sidebar of a dark theme.
                '[--ink-muted:var(--color-ink-muted)] [--ink:var(--color-ink)]',
                className,
            )}
        >
            {/* Thumb */}
            <span
                aria-hidden="true"
                data-feed-mode-thumb
                className={cn(
                    'absolute inset-y-[3px] left-[3px] w-[calc(50%-3px)] rounded-full bg-primary transition-transform duration-200 motion-reduce:transition-none',
                    mode === 'feed' && 'translate-x-full',
                )}
            />

            {/* Invitation */}
            <FeedModeHalf {...half} half="invitation" label="invitation" Icon={Mail} />

            {/* Feed mode's half reads Social Feed; the mode stays 'feed' */}
            <FeedModeHalf {...half} half="feed" label="socialFeed" Icon={Images} />
        </div>
    );
}

type FeedModeHalfProps = {
    half: FeedMode;
    label: 'invitation' | 'socialFeed';
    Icon: LucideIcon;
    mode: FeedMode;
    onSelect: (mode: FeedMode) => void;
};

function FeedModeHalf({ half, label, Icon, mode, onSelect }: FeedModeHalfProps) {
    const t = useTranslations('FeedLayout');
    const select = useCallback(() => onSelect(half), [half, onSelect]);
    const pressed = mode === half;

    return (
        <button
            type="button"
            aria-label={t(label)}
            title={t(label)}
            aria-pressed={pressed}
            onClick={select}
            className={cn(
                'relative z-10 flex h-[30px] items-center justify-center gap-1 rounded-full px-2.5 text-[12.5px] font-medium whitespace-nowrap transition-colors duration-200 before:absolute before:inset-x-0 before:-inset-y-[5px] motion-reduce:transition-none max-sm:w-10 max-sm:px-0',
                pressed ? 'text-primary-foreground' : 'text-ink-muted hover:text-ink',
            )}
        >
            <Icon className="h-3.5 w-3.5 shrink-0 max-sm:h-4 max-sm:w-4" aria-hidden="true" />
            <span className="max-sm:hidden">{t(label)}</span>
        </button>
    );
}

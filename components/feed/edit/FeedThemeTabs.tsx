'use client';

import { useTranslations } from 'next-intl';
import { type KeyboardEvent, useCallback } from 'react';

import { FEED_THEME_TABS, type FeedThemeTab } from '@/hooks/useFeedThemeTab';
import { cn } from '@/lib/utils';

type FeedThemeTabsProps = { tab: FeedThemeTab; tabId: (tab: FeedThemeTab) => string; panelId: string; onTab: (tab: FeedThemeTab) => void };

// The Theme sheet's two parts, in its title's place: the themes, and the picked theme's font pairings (KAN-338).
export function FeedThemeTabs({ tab, tabId, panelId, onTab }: FeedThemeTabsProps) {
    const t = useTranslations('ManagePage.sections');
    const tEditor = useTranslations('InvitationEditor');
    const labels: Record<FeedThemeTab, string> = { theme: t('theme'), fonts: tEditor('themeStyle.fonts') };

    function handleKeyDown(event: KeyboardEvent<HTMLDivElement>) {
        const last = FEED_THEME_TABS.length - 1;
        const current = FEED_THEME_TABS.indexOf(tab);
        let next: number;
        if (event.key === 'ArrowRight') next = current === last ? 0 : current + 1;
        else if (event.key === 'ArrowLeft') next = current === 0 ? last : current - 1;
        else if (event.key === 'Home') next = 0;
        else if (event.key === 'End') next = last;
        else return;
        event.preventDefault();
        onTab(FEED_THEME_TABS[next]);
        event.currentTarget.querySelectorAll<HTMLElement>('[role="tab"]')[next]?.focus();
    }

    return (
        <div role="tablist" onKeyDown={handleKeyDown} className="flex h-9 shrink-0 items-center rounded-[10px] bg-(--smd-editor-control) p-0.5">
            {FEED_THEME_TABS.map((value) => (
                <ThemeTab
                    key={value}
                    value={value}
                    label={labels[value]}
                    id={tabId(value)}
                    panelId={panelId}
                    isActive={value === tab}
                    onTab={onTab}
                />
            ))}
        </div>
    );
}

type ThemeTabProps = { value: FeedThemeTab; label: string; id: string; panelId: string; isActive: boolean; onTab: (tab: FeedThemeTab) => void };

function ThemeTab({ value, label, id, panelId, isActive, onTab }: ThemeTabProps) {
    const click = useCallback(() => onTab(value), [onTab, value]);

    return (
        <button
            type="button"
            role="tab"
            id={id}
            aria-selected={isActive}
            aria-controls={panelId}
            tabIndex={isActive ? 0 : -1}
            onClick={click}
            className={cn(
                // The tap area is taller than the pill.
                'relative h-8 rounded-lg px-3 text-[13px] font-semibold transition-colors after:absolute after:inset-x-0 after:-inset-y-1.5 focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none',
                isActive ? 'bg-(--smd-editor-strong) text-(--smd-editor-panel)' : 'text-(--smd-editor-text) hover:text-(--smd-editor-strong)',
            )}
        >
            {label}
        </button>
    );
}

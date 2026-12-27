import { useId, useState } from 'react';

export type FeedThemeTab = 'theme' | 'fonts';

export const FEED_THEME_TABS: readonly FeedThemeTab[] = ['theme', 'fonts'];

// The Theme sheet's tab: the themes or the font pairings. The sheet starts on the themes every time it opens, and goes
// back to them when there are no pairings to pick (another look, an undo).
export function useFeedThemeTab(open: boolean, hasFonts: boolean) {
    const id = useId();
    const [tab, setTab] = useState<FeedThemeTab>('theme');
    const [wasOpen, setWasOpen] = useState(open);

    const opens = open && !wasOpen;
    if (open !== wasOpen) setWasOpen(open);
    if ((opens || !hasFonts) && tab !== 'theme') setTab('theme');

    return { tab, setTab, tabId: (value: FeedThemeTab) => `${id}-${value}`, panelId: `${id}-panel` };
}

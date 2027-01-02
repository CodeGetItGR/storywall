'use client';

import { useMemo } from 'react';

import { feedTextColor, setFeedTextColor, takesFeedTextColor } from '@/lib/feedTextColor';
import type { InvitationEditorStore } from '@/lib/invitation/editorStore';
import type { InvitationSection } from '@/lib/invitation/sections';
import { settingMergeKey } from '@/lib/invitation/sectionSettings';

export type FeedTextColorField = {
    // undefined: the text follows the page.
    value: string | undefined;
    themeColors: readonly string[];
    onChange: (color: string | undefined) => void;
};

// The Text colour row of an open feed block that has text (KAN-279); null on every other block. Dragging through the
// circles is one undo step; Default is one more.
export function useFeedTextColorField(
    store: InvitationEditorStore,
    section: InvitationSection | null,
    themeColors: readonly string[],
): FeedTextColorField | null {
    return useMemo(() => {
        if (!section || section.locked || !takesFeedTextColor(section.type)) return null;
        const { id } = section;
        return {
            value: feedTextColor(section),
            themeColors,
            onChange: (color) =>
                store.getState().edit(setFeedTextColor(id, color), color === undefined ? undefined : settingMergeKey(id, 'textColor')),
        };
    }, [section, store, themeColors]);
}

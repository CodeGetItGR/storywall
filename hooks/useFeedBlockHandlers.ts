'use client';

import { useMemo } from 'react';

export type FeedBlockToolActions = {
    onSelect: (id: string) => void;
    onToggleVisible: (id: string) => void;
    onDelete: (id: string) => void;
};

// One block's callbacks, bound to its id, so the block and its tools get stable handlers.
export function useFeedBlockHandlers(id: string, actions: FeedBlockToolActions) {
    const { onSelect, onToggleVisible, onDelete } = actions;
    return useMemo(
        () => ({
            select: () => onSelect(id),
            toggleVisible: () => onToggleVisible(id),
            remove: () => onDelete(id),
        }),
        [id, onDelete, onSelect, onToggleVisible],
    );
}

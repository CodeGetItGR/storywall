'use client';

import { useCallback, useState } from 'react';

import type { FeedBlockActions } from '@/hooks/useFeedBlockActions';
import { usePaidEventExtras } from '@/hooks/usePaidEventExtras';
import { type PricedExtrasSource, usePricedExtras } from '@/hooks/usePricedExtras';
import type { EventDetailResponseDto } from '@/lib/api/types';
import { setFeedBlockVisible } from '@/lib/feedEditing';
import type { FeedEditSource } from '@/lib/feedEditSource';
import { moduleOfBlock } from '@/lib/feedModuleBlocks';
import type { InvitationDocument } from '@/lib/invitation/document';
import type { InvitationEditorStore } from '@/lib/invitation/editorStore';

type FeedPricedExtrasInput = {
    event: Pick<EventDetailResponseDto, 'id' | 'modules' | 'status'>;
    source: FeedEditSource | undefined;
    store: InvitationEditorStore;
    document: InvitationDocument;
    actions: Pick<FeedBlockActions, 'addModule' | 'closeAdd'>;
    // Selects a block that has just come on the page, and brings it into view.
    onShown: (id: string) => void;
    // The Add section sheet is open on a host's own event.
    asksPrices: boolean;
};

// The extras with a price in edit mode's Add section sheet: a trial's from its source, a host's from what the event can still
// buy. What they add to the page goes through the editor's store, so undo covers it.
export function useFeedPricedExtras({ event, source, store, document, actions, onShown, asksPrices }: FeedPricedExtrasInput) {
    const paid = usePaidEventExtras(event, asksPrices);
    // Kept while the sheet fades out, so its rows don't turn into tiles.
    const [lastPaid, setLastPaid] = useState<PricedExtrasSource | null>(null);
    if (asksPrices && paid !== lastPaid) setLastPaid(paid);

    const { addModule, closeAdd } = actions;
    const setBlock = useCallback(
        (module: 'wishbook' | 'gallery', shown: boolean) => {
            const { document: current, edit } = store.getState();
            const block = current.sections.find((section) => moduleOfBlock(section) === module);
            if (!shown) {
                if (block)
                    edit((draft) => {
                        draft.sections = draft.sections.filter((section) => moduleOfBlock(section) !== module);
                    });
            } else if (block) {
                edit(setFeedBlockVisible(block.id, true));
                closeAdd();
                onShown(block.id);
            } else addModule(module);
        },
        [addModule, closeAdd, onShown, store],
    );
    return usePricedExtras(source?.priced ?? (asksPrices ? paid : lastPaid), document, setBlock);
}

import { useCallback, useMemo, useState } from 'react';

import { useAppConfig } from '@/hooks/useAppConfig';
import { useContentAccess } from '@/hooks/useContentAccess';
import type { FeedTopDesign } from '@/hooks/useFeedTop';
import { useFeedWishbookBlock } from '@/hooks/useFeedWishbookBlock';
import { useCreateWishbookEntry } from '@/hooks/useWishbook';
import type { DesignWish } from '@/lib/designs/values/wishes';
import { isModuleAvailable } from '@/lib/eventLifecycle';
import { useActiveMember } from '@/providers/EventProvider';

// What the wishbook allows until the app's settings say otherwise.
const MAX_LENGTH = 2000;

// The wishes of an event for a design's section: the wishbook's own rules for who reads and who writes, and the ones this
// guest has sent since the page was opened, which show before the server's list is here again.
export function useDesignWishes({ event, asHost, isPreview }: FeedTopDesign) {
    const block = useFeedWishbookBlock(event, isModuleAvailable(event.modules, 'wishbook'), !asHost && isPreview);
    const maxLength = useAppConfig().data?.contentLimits.wishbookMessageMaxLength ?? MAX_LENGTH;
    const { isDemoBuilder } = useContentAccess();
    const guestName = useActiveMember()?.displayName ?? undefined;
    const { mutateAsync } = useCreateWishbookEntry(event.id);
    const [sent, setSent] = useState<readonly DesignWish[]>([]);

    const send = useCallback(
        async (message: string) => {
            // In a preview the event isn't there to write to.
            const saved = isPreview ? null : await mutateAsync({ message, guestName: isDemoBuilder ? undefined : guestName });
            setSent((before) => [{ id: saved?.id ?? `sent-${before.length + 1}`, guestName: saved?.guestName ?? null, message }, ...before]);
        },
        [isPreview, mutateAsync, isDemoBuilder, guestName],
    );

    // A recording has nothing to read on a balloon: it is on the wishbook's page.
    const wishes = useMemo(() => {
        const ids = new Set(sent.map(({ id }) => id));
        const saved = block.wishes.flatMap(({ id, guestName: author, message }) => (message?.trim() && !ids.has(id) ? [{ id, guestName: author, message }] : []));
        return [...sent, ...saved];
    }, [sent, block.wishes]);

    return { ...block, wishes, sentIds: useMemo(() => sent.map(({ id }) => id), [sent]), maxLength, send };
}

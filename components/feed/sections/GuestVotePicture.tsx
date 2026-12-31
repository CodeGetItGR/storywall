'use client';

import { HeOrSheCardShell } from '@/components/feed/HeOrSheCardShell';
import { HeOrSheGuessRow } from '@/components/feed/HeOrSheGuessRow';
import { useModuleCopy } from '@/hooks/useModuleCopy';
import type { EventTypeConvention } from '@/lib/api/types';
import { HE_OR_SHE_MODULE } from '@/lib/heOrShe';
import { cn } from '@/lib/utils';

type GuestVotePictureProps = { eventType: EventTypeConvention; underTools?: boolean };

const noop = () => {};

// The guests' Boy or Girl? card (GuestVoteCard) as a host sees it while editing: before any vote, with nothing to press.
// underTools: with room for the block's tools at the top.
export function GuestVotePicture({ eventType, underTools = false }: GuestVotePictureProps) {
    const title = useModuleCopy(eventType)(HE_OR_SHE_MODULE).name;
    return (
        <div inert className={cn(underTools && 'pt-14')}>
            <HeOrSheCardShell title={title} closesTime={null}>
                <HeOrSheGuessRow isSending={false} error={null} selected={null} onGuessAction={noop} />
            </HeOrSheCardShell>
        </div>
    );
}

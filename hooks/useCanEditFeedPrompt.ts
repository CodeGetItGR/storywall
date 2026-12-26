'use client';

import type { EventDetailResponseDto } from '@/lib/api/types';
import { isEventWritable } from '@/lib/eventLifecycle';
import { useFeedEditorEnabled } from '@/providers/FeedEditorFlagProvider';

// KAN-344: hosts and co-hosts edit the photo prompt in place on any feed plan, while the event can change. Edit mode
// is Save my date's only; the prompt isn't.
export function useCanEditFeedPrompt(event: Pick<EventDetailResponseDto, 'status'>, isHost: boolean): boolean {
    return useFeedEditorEnabled() && isHost && isEventWritable(event.status);
}

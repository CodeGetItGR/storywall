'use client';

import { useLocalizedAppEventTypeCopy } from '@/hooks/useLocalizedAppEventTypeCopy';
import type { EventTypeConvention } from '@/lib/api/types';

// The event type's name, as admin has written it.
export function ReviewEventType({ eventType }: { eventType: EventTypeConvention }) {
    return useLocalizedAppEventTypeCopy()(eventType).name;
}

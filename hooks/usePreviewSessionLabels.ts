'use client';

import { useTranslations } from 'next-intl';
import { useMemo } from 'react';

import type { EventTypeConvention } from '@/lib/api/types';
import { getInitialSessionTitleKey } from '@/lib/createEventCatalog';

// The titles of a theme preview's two sessions, in the viewer's language.
export function usePreviewSessionLabels(eventType: EventTypeConvention): { ceremony: string; reception: string } {
    const t = useTranslations('CreateEventPage');
    const tHints = useTranslations('SectionStart.hints.program');
    const sessionTitleKey = getInitialSessionTitleKey(eventType);
    const ceremony = t.has(sessionTitleKey) ? t(sessionTitleKey) : '';
    const reception = tHints('reception');
    return useMemo(() => ({ ceremony, reception }), [ceremony, reception]);
}

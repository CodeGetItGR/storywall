'use client';

import { useLocale, useTranslations } from 'next-intl';
import { useCallback } from 'react';

import { sectionHint, type SectionHinter } from '@/lib/invitation/sectionHints';

// The grey hints for a section's empty fields, in the host's language and for the event's type (KAN-294).
export function useSectionHinter(eventType: string | null | undefined): SectionHinter {
    const locale = useLocale();
    const t = useTranslations('SectionStart.hints');
    const tText = useTranslations('SectionStart.text');
    // A translator reads the same words for one language, so the language alone decides when this changes.
    return useCallback(
        (section, path) => {
            const hint = sectionHint(section, path, eventType);
            if (!hint) return undefined;
            if ('time' in hint) return hint.time;
            return 'text' in hint ? tText(hint.text) : t(hint.key);
        },
        // eslint-disable-next-line react-hooks/exhaustive-deps
        [locale, eventType],
    );
}

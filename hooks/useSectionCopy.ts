'use client';

import { useLocale, useTranslations } from 'next-intl';
import { useMemo } from 'react';

import type { SectionCopy, SectionTextKey } from '@/lib/invitation/newSection';

// The headings a new section starts with, in the host's language (KAN-294), and on the feed the language of its date.
// Not in the standalone editor or a new theme (feed: false): there the date's language is the whole invitation's.
// The same function for as long as the language stays, so the lists and previews built from it are not rebuilt on every render.
export function useSectionCopy({ feed = true }: { feed?: boolean } = {}): SectionCopy {
    const locale = useLocale();
    const t = useTranslations('SectionStart.text');
    // A translator reads the same words for one language, so the language alone decides when this changes.
    return useMemo(() => {
        const copy = (key: SectionTextKey) => t(key);
        return feed ? Object.assign(copy, { dateLanguage: locale === 'en' ? ('en' as const) : ('el' as const) }) : copy;
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [locale, feed]);
}

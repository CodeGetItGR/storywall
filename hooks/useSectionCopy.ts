'use client';

import { useLocale, useTranslations } from 'next-intl';
import { useCallback } from 'react';

import type { SectionCopy } from '@/lib/invitation/newSection';

// The headings a new section starts with, in the host's language (KAN-294). The same function for as long as the
// language stays, so the lists and previews built from it are not rebuilt on every render.
export function useSectionCopy(): SectionCopy {
    const locale = useLocale();
    const t = useTranslations('SectionStart.text');
    // A translator reads the same words for one language, so the language alone decides when this changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    return useCallback((key) => t(key), [locale]);
}

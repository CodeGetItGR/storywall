import { renderHook } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import type { ReactNode } from 'react';
import { describe, expect, it } from 'vitest';

import { useSectionCopy } from '@/hooks/useSectionCopy';
import el from '@/messages/el.json';
import en from '@/messages/en.json';

const inLocale = (locale: 'el' | 'en') =>
    function Wrapper({ children }: { children: ReactNode }) {
        return (
            <NextIntlClientProvider locale={locale} messages={{ SectionStart: (locale === 'en' ? en : el).SectionStart }}>
                {children}
            </NextIntlClientProvider>
        );
    };

describe('useSectionCopy', () => {
    it.each(['el', 'en'] as const)('gives the headings and the date language of a host in %s', (locale) => {
        const { result } = renderHook(() => useSectionCopy(), { wrapper: inLocale(locale) });
        expect(result.current('faqTitle')).toBe((locale === 'en' ? en : el).SectionStart.text.faqTitle);
        expect(result.current.dateLanguage).toBe(locale);
    });

    it('leaves the date as it is off the feed, and stays the same function between renders', () => {
        const { result, rerender } = renderHook(() => useSectionCopy({ feed: false }), { wrapper: inLocale('en') });
        const first = result.current;
        expect(first.dateLanguage).toBeUndefined();
        rerender();
        expect(result.current).toBe(first);
    });
});

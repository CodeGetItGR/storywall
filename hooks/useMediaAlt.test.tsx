import { renderHook } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import type { ReactNode } from 'react';
import { describe, expect, it } from 'vitest';

import { useMediaAlt } from '@/hooks/useMediaAlt';
import el from '@/messages/el.json';
import en from '@/messages/en.json';

function describeIn(locale: 'el' | 'en') {
    const wrapper = ({ children }: { children: ReactNode }) => (
        <NextIntlClientProvider locale={locale} messages={locale === 'el' ? el : en}>
            {children}
        </NextIntlClientProvider>
    );
    return renderHook(() => useMediaAlt(), { wrapper }).result.current;
}

const guest = { anonymousUploaderName: null, mediaType: 'IMAGE', proCredit: null } as const;

describe('useMediaAlt', () => {
    it('names the person who sent it', () => {
        const alt = describeIn('en');
        expect(alt({ ...guest, anonymousUploaderName: 'Maria' })).toBe('Photo by Maria');
        expect(alt({ ...guest, anonymousUploaderName: 'Maria', mediaType: 'VIDEO' })).toBe('Video by Maria');
    });

    it('names the vendor, or what they do when they have no business name', () => {
        const alt = describeIn('en');
        expect(alt({ ...guest, proCredit: { businessName: 'Studio X', vendorType: 'PHOTOGRAPHER' } })).toBe('Photo by Studio X');
        expect(alt({ ...guest, proCredit: { businessName: null, vendorType: 'PHOTOGRAPHER' } })).toBe('Photo by Photographer');
    });

    it('says guest photo or video when nobody is named', () => {
        const alt = describeIn('en');
        expect(alt(guest)).toBe('Guest photo');
        expect(alt({ ...guest, anonymousUploaderName: ' ', mediaType: 'VIDEO' })).toBe('Guest video');
    });

    it('speaks Greek', () => {
        const alt = describeIn('el');
        expect(alt({ ...guest, anonymousUploaderName: 'Maria', mediaType: 'VIDEO' })).toBe('Βίντεο από Maria');
        expect(alt(guest)).toBe('Φωτογραφία καλεσμένου');
    });
});

import { renderHook } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import type { ReactNode } from 'react';
import { describe, expect, it } from 'vitest';

import { useApiErrorMessage } from '@/hooks/useApiErrorMessage';
import { ApiError } from '@/lib/api/client';
import el from '@/messages/el.json';
import en from '@/messages/en.json';

function describeIn(locale: 'en' | 'el', error: unknown): string {
    const messages = locale === 'en' ? en : el;
    const wrapper = ({ children }: { children: ReactNode }) => (
        <NextIntlClientProvider locale={locale} messages={messages} timeZone="UTC">
            {children}
        </NextIntlClientProvider>
    );
    return renderHook(() => useApiErrorMessage(), { wrapper }).result.current(error);
}

describe('useApiErrorMessage', () => {
    // Every join path (invite accept, member create, claim, co-host, gift claim) shows this.
    it('maps 4014 EVENT_BANNED to the localized refusal', () => {
        const banned = new ApiError(403, { errorCode: 4014, detail: 'backend detail' });

        expect(describeIn('en', banned)).toBe("You can't join this event.");
        expect(describeIn('el', banned)).toBe('Δεν μπορείτε να συμμετάσχετε σε αυτή την εκδήλωση.');
    });

    it('says why an account with many unpaid events cannot create another yet', () => {
        const many = new ApiError(409, { errorCode: 5234, detail: 'backend detail' });
        expect(describeIn('en', many)).toBe('You created too many events without publishing. Try again in a few days.');
        expect(describeIn('el', many)).toBe('Δημιουργήσατε πολλές εκδηλώσεις χωρίς δημοσίευση. Δοκιμάστε ξανά σε λίγες μέρες.');
    });

    it('gives a 429 with a short wait in seconds', () => {
        const limited = new ApiError(429, { errorCode: 3010, retryAfterSeconds: 30 });

        expect(describeIn('en', limited)).toBe('Too many requests. Try again in 30s.');
    });

    // An upload budget's 429 can ask for most of an hour.
    it('gives a 429 with a long wait in minutes', () => {
        const limited = new ApiError(429, { errorCode: 3010, retryAfterSeconds: 3540 });

        expect(describeIn('en', limited)).toBe('Too many requests. Try again in 59 min.');
        expect(describeIn('el', limited)).toBe('Πάρα πολλά αιτήματα. Δοκιμάστε ξανά σε 59 λεπτά.');
    });

    it('maps 3045 to the two-downloads-at-a-time copy, not the generic 429', () => {
        const busy = new ApiError(429, { errorCode: 3045, retryAfterSeconds: 60 });

        expect(describeIn('en', busy)).toBe('You already have two downloads running. Start another once one finishes.');
    });

    it('maps 3046 to the daily download limit, with the wait in hours', () => {
        const spent = new ApiError(429, { errorCode: 3046, retryAfterSeconds: 3 * 3600 + 5 });
        const spentSoon = new ApiError(429, { errorCode: 3046, retryAfterSeconds: 600 });

        expect(describeIn('en', spent)).toBe("This event has reached today's download limit. Try again in about 4 hours.");
        expect(describeIn('en', spentSoon)).toBe("This event has reached today's download limit. Try again in about an hour.");
        expect(describeIn('el', spent)).toBe('Η εκδήλωση έφτασε το σημερινό όριο λήψεων. Δοκιμάστε ξανά σε περίπου 4 ώρες.');
    });

    it.each([
        [5117, 'That address already has a co-host invitation waiting. Revoke it to send a new one.'],
        [5119, 'The server is busy right now. Try again in a moment.'],
        [5128, 'This was just changed somewhere else. Refresh and try again.'],
        [5143, 'This theme is no longer available. Pick another.'],
        [3052, "This file isn't a WOFF2, TTF or OTF font, or it's damaged. Choose another file with a single font."],
        [3053, 'This font file is too large. Choose a smaller one, for example a version with only Greek and Latin letters.'],
        [3054, "This font can't write every Greek and Latin letter that event titles need. Choose a font that covers both."],
        [3055, 'The title colour is too close to the background colour. Choose a darker or lighter one.'],
        [5145, "This font can't be used in a theme: it doesn't exist, it's archived, or it has no font file yet. Choose another font."],
        [5146, 'A font with this key already exists. Choose a different key.'],
        [5147, "Fonts in TTF or OTF format can't be converted right now. Upload a WOFF2 file, or try again later."],
        [5144, 'This event has ended.'],
        [5148, 'There are no messages yet, so there is nothing to put in a book.'],
        [5149, "The book can't be created right now. Please try again later."],
        [5141, 'You have reached the story limit. Older stories expire after 24 hours, or delete one to post another.'],
    ])('maps %i to its own copy', (errorCode, message) => {
        expect(describeIn('en', new ApiError(409, { errorCode }))).toBe(message);
    });

    // The theme font and title colour errors arrive localized (Accept-Language) and name the
    // specifics (missing letters, file size, measured contrast), so the backend detail wins.
    it.each([3052, 3053, 3054, 3055, 5145, 5146, 5147])('shows the backend detail for %i when there is one', (errorCode) => {
        const error = new ApiError(400, { errorCode, detail: 'Λείπουν τα γράμματα: Ψ, Ω.' });

        expect(describeIn('el', error)).toBe('Λείπουν τα γράμματα: Ψ, Ω.');
    });

    it.each(['', '   '])('falls back to the localized copy when a theme font detail is blank (%j)', (detail) => {
        expect(describeIn('en', new ApiError(400, { errorCode: 3053, detail }))).toBe(
            'This font file is too large. Choose a smaller one, for example a version with only Greek and Latin letters.',
        );
    });

    it('falls back to the localized copy for a theme font error without detail', () => {
        expect(describeIn('el', new ApiError(400, { errorCode: 3053 }))).toBe(
            'Το αρχείο της γραμματοσειράς είναι πολύ μεγάλο. Επιλέξτε μικρότερο, για παράδειγμα μια έκδοση μόνο με ελληνικά και λατινικά γράμματα.',
        );
    });

    it('has the 5147 copy in Greek too', () => {
        expect(describeIn('el', new ApiError(503, { errorCode: 5147 }))).toBe(
            'Οι γραμματοσειρές σε μορφή TTF ή OTF δεν μπορούν να μετατραπούν αυτή τη στιγμή. Ανεβάστε αρχείο WOFF2 ή δοκιμάστε ξανά αργότερα.',
        );
    });

    it('names the print list and print size limits', () => {
        expect(describeIn('en', new ApiError(400, { errorCode: 5183 }))).toBe('A list holds up to 100 photos.');
        expect(describeIn('el', new ApiError(400, { errorCode: 5183 }))).toBe('Μια λίστα χωράει έως 100 φωτογραφίες.');
        expect(describeIn('en', new ApiError(400, { errorCode: 5184 }))).toBe('You can list up to 8 sizes.');
        expect(describeIn('el', new ApiError(400, { errorCode: 5184 }))).toBe('Μπορείτε να ορίσετε έως 8 μεγέθη.');
    });

    // Every fallback the mapper can pick exists in both languages.
    it('has the same ApiErrors keys in en and el', () => {
        const enKeys = Object.keys(en.ApiErrors).sort();
        expect(Object.keys(el.ApiErrors).sort()).toEqual(enKeys);
        expect(enKeys).toContain('themeFontConversionUnavailable');
    });
});

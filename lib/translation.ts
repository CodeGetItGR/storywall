import type { Locale } from '@/i18n/config';
import { ApiError } from '@/lib/api/client';
import { getErrorCode } from '@/lib/api/errors';

// The alphabet each app language is written in. A new language adds its script here and to the backend's
// app.translation.languages.
export const LOCALE_SCRIPTS: Record<Locale, 'Greek' | 'Latin'> = { el: 'Greek', en: 'Latin' };

const GREEK_LETTER = /\p{Script=Greek}/gu;
const LATIN_LETTER = /\p{Script=Latin}/gu;

function count(text: string, pattern: RegExp): number {
    return text.match(pattern)?.length ?? 0;
}

// Offer Translate when the text has more letters in another alphabet than in the reader's own. Digits, emoji and
// punctuation don't count, so text without letters is never offered. Greeklish counts as Latin.
export function shouldOfferTranslation(text: string, locale: Locale): boolean {
    const greek = count(text, GREEK_LETTER);
    const latin = count(text, LATIN_LETTER);
    const own = LOCALE_SCRIPTS[locale] === 'Greek' ? greek : latin;
    const other = LOCALE_SCRIPTS[locale] === 'Greek' ? latin : greek;
    return other > own;
}

// A short, stable fingerprint of a text (FNV-1a, 32-bit), so a cached translation is keyed to the text it
// translated and an edit asks again. Not for security.
export function textFingerprint(text: string): string {
    let hash = 0x811c9dc5;
    for (let i = 0; i < text.length; i++) {
        hash ^= text.charCodeAt(i);
        hash = Math.imul(hash, 0x01000193);
    }
    return (hash >>> 0).toString(36);
}

// Not in ERROR_CODES: there every code needs a generic message, and this one only ever shows in the Translate
// toggle, in its own words.
const TRANSLATION_UNAVAILABLE_CODE = 9005;

// Translation was switched off or ran out of this month's budget. An Azure failure (502 / 9006) and a busy server
// (503 / 5119) are not this: they keep the button and get the "Try again" message.
export function isTranslationUnavailableError(error: unknown): boolean {
    return error instanceof ApiError && error.status === 503 && getErrorCode(error) === TRANSLATION_UNAVAILABLE_CODE;
}

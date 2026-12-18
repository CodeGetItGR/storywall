import { describe, expect, it } from 'vitest';

import { ApiError } from '@/lib/api/client';
import { isTranslationUnavailableError, shouldOfferTranslation, textFingerprint } from '@/lib/translation';

describe('shouldOfferTranslation', () => {
    it('offers Greek text to an English reader', () => {
        expect(shouldOfferTranslation('Να ζήσετε! Ευχόμαστε πολλά χρόνια ευτυχίας.', 'en')).toBe(true);
    });

    it('offers English text to a Greek reader', () => {
        expect(shouldOfferTranslation('Congratulations to you both!', 'el')).toBe(true);
    });

    it('does not offer text already in the reader’s alphabet', () => {
        expect(shouldOfferTranslation('Congratulations to you both!', 'en')).toBe(false);
        expect(shouldOfferTranslation('Να ζήσετε!', 'el')).toBe(false);
    });

    it('goes by the alphabet with more letters in mixed text', () => {
        expect(shouldOfferTranslation('Καλή διασκέδαση σε όλους στο party', 'en')).toBe(true);
        expect(shouldOfferTranslation('Great party, ευχαριστώ', 'el')).toBe(true);
        expect(shouldOfferTranslation('Great party, ευχαριστώ', 'en')).toBe(false);
    });

    it('never offers text without letters', () => {
        expect(shouldOfferTranslation('🎉🎉 2026!!', 'en')).toBe(false);
        expect(shouldOfferTranslation('', 'el')).toBe(false);
    });

    it('treats Greeklish as Latin', () => {
        expect(shouldOfferTranslation('Na zisete! Polla xronia', 'el')).toBe(true);
        expect(shouldOfferTranslation('Na zisete! Polla xronia', 'en')).toBe(false);
    });
});

describe('textFingerprint', () => {
    it('is stable for the same text and differs after an edit', () => {
        expect(textFingerprint('Have fun!')).toBe(textFingerprint('Have fun!'));
        expect(textFingerprint('Have fun!')).not.toBe(textFingerprint('Have fun!!'));
    });
});

describe('isTranslationUnavailableError', () => {
    it('is the 503 with code 9005 only', () => {
        expect(isTranslationUnavailableError(new ApiError(503, { errorCode: 9005, title: 'x', status: 503 }))).toBe(true);
        expect(isTranslationUnavailableError(new ApiError(503, { errorCode: 5119, title: 'x', status: 503 }))).toBe(false);
        expect(isTranslationUnavailableError(new ApiError(429, { errorCode: 9005, title: 'x', status: 429 }))).toBe(false);
        expect(isTranslationUnavailableError(new Error('x'))).toBe(false);
    });
});

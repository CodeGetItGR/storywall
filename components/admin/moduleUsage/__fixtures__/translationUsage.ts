import type { TranslationMetricsResponseDto } from '@/lib/api/types';

export function translationUsageFixture(): TranslationMetricsResponseDto {
    return {
        monthCharsUsed: 412300,
        monthCharBudget: 1900000,
        minEvents: 5,
        events: 12,
        rows: [
            { kind: 'COMMENT', sourceLanguage: 'en', targetLanguage: 'el', taps: 40, savedCopyTaps: 25, newTranslations: 15, charsSent: 1800 },
            { kind: 'POST', sourceLanguage: 'el', targetLanguage: 'en', taps: 1250, savedCopyTaps: 900, newTranslations: 350, charsSent: 61000 },
            { kind: 'POST', sourceLanguage: 'und', targetLanguage: 'el', taps: 2, savedCopyTaps: 2, newTranslations: 0, charsSent: 0 },
        ],
    };
}

export function hiddenEventsTranslationUsageFixture(): TranslationMetricsResponseDto {
    return { ...translationUsageFixture(), events: null };
}

export function emptyTranslationUsageFixture(): TranslationMetricsResponseDto {
    return { ...translationUsageFixture(), monthCharsUsed: 0, events: null, rows: [] };
}

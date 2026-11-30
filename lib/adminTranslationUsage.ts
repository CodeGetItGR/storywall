import type { TranslationMetricsResponseDto, TranslationMetricsRowDto } from '@/lib/api/types';
import { numberFormat } from '@/lib/format';

const KIND_ORDER: TranslationMetricsRowDto['kind'][] = ['POST', 'COMMENT'];
// The backend's "undetermined" source. Intl.DisplayNames has no useful name for it.
const UNKNOWN_LANGUAGE = 'und';
const DASH = '—';

export interface TranslationUsageRow {
    key: string;
    languages: string;
    taps: string;
    savedCopyTaps: string;
    newTranslations: string;
    charsSent: string;
}

export interface TranslationUsageGroup {
    kind: TranslationMetricsRowDto['kind'];
    rows: TranslationUsageRow[];
}

export interface TranslationUsageView {
    monthUsed: string;
    monthBudget: string;
    // A dash when suppressed (fewer than minEvents events).
    events: string;
    groups: TranslationUsageGroup[];
}

function languageName(names: Intl.DisplayNames, code: string): string {
    if (code === UNKNOWN_LANGUAGE) return DASH;
    return names.of(code) ?? code;
}

export function translationUsageView(locale: string, usage: TranslationMetricsResponseDto): TranslationUsageView {
    const count = numberFormat(locale);
    const names = new Intl.DisplayNames([locale], { type: 'language' });
    const capitalize = (name: string) => name.charAt(0).toLocaleUpperCase(locale) + name.slice(1);

    const groups = KIND_ORDER.map((kind) => ({
        kind,
        rows: usage.rows
            .filter((row) => row.kind === kind)
            .map((row) => ({
                key: `${row.kind}-${row.sourceLanguage}-${row.targetLanguage}`,
                languages: `${capitalize(languageName(names, row.sourceLanguage))} → ${capitalize(languageName(names, row.targetLanguage))}`,
                taps: count.format(row.taps),
                savedCopyTaps: count.format(row.savedCopyTaps),
                newTranslations: count.format(row.newTranslations),
                charsSent: count.format(row.charsSent),
            })),
    })).filter((group) => group.rows.length > 0);

    return {
        monthUsed: count.format(usage.monthCharsUsed),
        monthBudget: count.format(usage.monthCharBudget),
        events: usage.events === null ? DASH : count.format(usage.events),
        groups,
    };
}

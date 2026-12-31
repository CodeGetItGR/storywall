'use client';

import { useTranslations } from 'next-intl';
import { useCallback } from 'react';

import { isValidNumberDraft, type KnownConfigField } from '@/lib/planModuleConfig';

// What is wrong with a module's settings as typed, per field.
export function useConfigFieldErrors() {
    const t = useTranslations('AdminPage.plans.grid.cell');

    return useCallback(
        (fields: readonly KnownConfigField[], draft: Record<string, string>, limitedKeys: readonly string[]) => {
            const errors: Record<string, string> = {};
            for (const field of fields) {
                if (field.type !== 'number') continue;
                // Unlimited counts have no number to check; "Up to" and required fields need a valid one.
                if (!field.required && !limitedKeys.includes(field.key)) continue;
                if (isValidNumberDraft(field, draft[field.key] ?? '')) continue;
                errors[field.key] = field.storage
                    ? t('invalidStorage')
                    : field.max === undefined
                      ? t('invalidNumber', { min: field.min ?? 0 })
                      : t('invalidNumberRange', { min: field.min ?? 0, max: field.max });
            }
            return errors;
        },
        [t],
    );
}

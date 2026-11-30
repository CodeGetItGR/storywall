'use client';

import { useTranslations } from 'next-intl';

import { TranslationUsageTable } from '@/components/admin/moduleUsage/TranslationUsageTable';
import type { TranslationUsageView } from '@/lib/adminTranslationUsage';
import { adminErrorMessageKey } from '@/lib/adminUtils';

interface TranslationUsageSectionProps {
    view: TranslationUsageView | undefined;
    error: unknown;
}

export function TranslationUsageSection({ view, error }: TranslationUsageSectionProps) {
    const t = useTranslations('AdminPage');

    return (
        <section aria-labelledby="translation-usage-heading" className="space-y-3 pt-4">
            {/* Header */}
            <h2 id="translation-usage-heading" className="text-base font-bold text-ink">
                {t('translations.title')}
            </h2>

            {Boolean(error) && <p className="text-sm text-status-danger">{t(`errors.${adminErrorMessageKey(error)}`)}</p>}

            {view && (
                <>
                    {/* Budget and events */}
                    <div className="space-y-1 text-sm text-ink-muted">
                        <p>{t('translations.monthLine', { used: view.monthUsed, budget: view.monthBudget })}</p>
                        <p>{t('translations.events', { count: view.events })}</p>
                    </div>

                    {/* Language pairs */}
                    {view.groups.length > 0 ? (
                        <TranslationUsageTable groups={view.groups} />
                    ) : (
                        <p className="text-sm text-ink-muted">{t('translations.empty')}</p>
                    )}
                </>
            )}
        </section>
    );
}

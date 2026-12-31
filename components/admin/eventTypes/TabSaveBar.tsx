'use client';

import { useTranslations } from 'next-intl';
import type { ReactNode } from 'react';

import { QuietButton } from '@/components/admin/priceTable/PriceTableButtons';

// The bar at the bottom of a tab with something unsaved.
export function TabSaveBar({
    summary,
    notices,
    problems,
    isSaving,
    onCancelAction,
    children,
}: {
    summary: string | null;
    notices: string[];
    problems: string[];
    isSaving: boolean;
    // Null: nothing to undo.
    onCancelAction: (() => void) | null;
    children: ReactNode;
}) {
    const t = useTranslations('AdminPage');

    return (
        <div className="fixed inset-x-0 bottom-0 z-30 border-t border-border bg-card px-4 py-3 sm:px-6 lg:left-64 lg:px-8">
            <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-x-6 gap-y-2.5">
                {/* What it does, and what stops it */}
                <div className="min-w-0 flex-1 text-sm">
                    <p role="status" className="font-semibold text-ink">
                        {summary}
                    </p>
                    {notices.map((line) => (
                        <p key={line} className="text-ink-muted">
                            {line}
                        </p>
                    ))}
                    {problems.length > 0 && (
                        <div role="alert" className="font-medium text-status-danger">
                            {problems.map((line) => (
                                <p key={line}>{line}</p>
                            ))}
                        </div>
                    )}
                </div>
                {/* Buttons */}
                <div className="flex shrink-0 gap-2">
                    {onCancelAction && (
                        <QuietButton onClick={onCancelAction} disabled={isSaving}>
                            {t('cancel')}
                        </QuietButton>
                    )}
                    {children}
                </div>
            </div>
        </div>
    );
}

'use client';

import { useTranslations } from 'next-intl';
import type { ReactNode } from 'react';

import { PlanNotices } from '@/components/admin/plans/PlanNotices';
import { PlanProblemList } from '@/components/admin/plans/PlanProblemList';
import { OldPlansOnlyList } from '@/components/admin/priceTable/OldPlansOnlyList';
import { PriceTableChange } from '@/components/admin/priceTable/PriceTableChange';
import type { PriceTableText } from '@/hooks/usePriceTableText';
import type { PriceTablePlanLineDto, PriceTableReviewDto } from '@/lib/api/types';

// What saving would do to one event type, in the server's words turned into ours.
export function PriceTableReview({ review, text }: { review: PriceTableReviewDto; text: PriceTableText }) {
    const t = useTranslations('AdminPage.plans');
    const { goesOnSale, goesOffSale, changed, discountCodes, addons } = review;
    const refusals = text.refusalLines(review.refusals);
    const isEmpty = goesOnSale.length + goesOffSale.length + changed.length + refusals.length === 0;

    return (
        <div className="space-y-5">
            {/* What stops it */}
            {refusals.length > 0 && (
                <div role="alert" className="rounded-lg bg-status-danger-wash px-3 py-2">
                    <PlanProblemList lines={refusals} />
                </div>
            )}

            {/* What to know */}
            <PlanNotices lines={text.noticeLines(review.notices)} />

            {isEmpty && <p className="text-sm text-ink-muted">{t('noPendingChanges')}</p>}

            {/* Goes on sale */}
            {goesOnSale.length > 0 && (
                <ReviewSection title={t('priceTable.goesOnSale')}>
                    <PlanLines lines={goesOnSale} text={text} />
                </ReviewSection>
            )}

            {/* Changes */}
            {changed.length > 0 && (
                <ReviewSection title={t('priceTable.changes')}>
                    <ul className="space-y-3">
                        {changed.map((change) => (
                            <PriceTableChange key={change.code} change={change} text={text} />
                        ))}
                    </ul>
                </ReviewSection>
            )}

            {/* Goes off sale */}
            {goesOffSale.length > 0 && (
                <ReviewSection title={t('priceTable.goesOffSale')}>
                    <PlanLines lines={goesOffSale} text={text} />
                </ReviewSection>
            )}

            {/* Codes and add-ons left on old plans */}
            {discountCodes.length > 0 && (
                <ReviewSection title={t('priceTable.notices.codes', { count: discountCodes.length })}>
                    <OldPlansOnlyList items={discountCodes} />
                </ReviewSection>
            )}
            {addons.length > 0 && (
                <ReviewSection title={t('priceTable.notices.addons', { count: addons.length })}>
                    <OldPlansOnlyList items={addons} />
                </ReviewSection>
            )}
        </div>
    );
}

function ReviewSection({ title, children }: { title: string; children: ReactNode }) {
    return (
        <section>
            <h4 className="mb-2 text-sm font-bold text-ink">{title}</h4>
            {children}
        </section>
    );
}

function PlanLines({ lines, text }: { lines: PriceTablePlanLineDto[]; text: PriceTableText }) {
    const t = useTranslations('AdminPage.events');

    return (
        <ul className="divide-y divide-border text-sm">
            {lines.map((line) => (
                <li key={line.code} className="flex items-baseline justify-between gap-3 py-1.5">
                    <span className="min-w-0">
                        <span className="block text-ink">{text.lineName(line)}</span>
                        <span className="block font-mono text-[11px] break-all text-ink-muted">{line.code}</span>
                    </span>
                    <span className="shrink-0 text-right font-mono text-ink">
                        <span className="block">{text.money(line.priceAmountMinor)}</span>
                        <span className="block text-[11px] text-ink-muted">
                            {text.storage(line.storageBytes)}
                            {line.paidEvents > 0 && ` · ${t('count', { count: line.paidEvents })}`}
                        </span>
                    </span>
                </li>
            ))}
        </ul>
    );
}

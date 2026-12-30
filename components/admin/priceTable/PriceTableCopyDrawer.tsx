'use client';

import { useTranslations } from 'next-intl';
import { useCallback } from 'react';

import { AdminDrawer } from '@/components/admin/AdminDrawer';
import { MainButton, QuietButton } from '@/components/admin/priceTable/PriceTableButtons';
import { PriceTableReview } from '@/components/admin/priceTable/PriceTableReview';
import { PriceTableStep } from '@/components/admin/priceTable/PriceTableStep';
import { useLocalizedText } from '@/hooks/useLocalizedText';
import { usePriceTableCopy } from '@/hooks/usePriceTableCopy';
import { usePriceTableText } from '@/hooks/usePriceTableText';
import type { PlatformEventTypeResponseDto, PriceTableResponseDto } from '@/lib/api/types';

const FORM_ID = 'price-table-copy-form';

// Copy to other event types: which ones, then the same review for each, then Put on sale. Mounted anew each time.
export function PriceTableCopyDrawer({
    open,
    table,
    eventTypes,
    onCloseAction,
    onClosedAction,
    onSavedAction,
}: {
    open: boolean;
    table: PriceTableResponseDto;
    eventTypes: PlatformEventTypeResponseDto[];
    onCloseAction: () => void;
    onClosedAction: () => void;
    onSavedAction: (tables: PriceTableResponseDto[]) => void;
}) {
    const t = useTranslations('AdminPage');
    const localizedText = useLocalizedText();
    const copy = usePriceTableCopy(table, onSavedAction);
    const text = usePriceTableText(table.currency);
    const { reviews } = copy;
    const title = reviews ? t('accounts.provision.review') : t('plans.priceTable.copy');
    const typeName = useCallback(
        (key: string) => localizedText(eventTypes.find((type) => type.eventTypeKey === key)?.name, key),
        [eventTypes, localizedText],
    );

    return (
        <AdminDrawer
            open={open}
            onClose={onCloseAction}
            onClosed={onClosedAction}
            closeLabel={t('cancel')}
            closeDisabled={copy.isBusy}
            size="wide"
            title={title}
            subtitle={typeName(table.eventType)}
            footer={
                <>
                    <div>
                        {reviews && (
                            <QuietButton onClick={copy.goBack} disabled={copy.isBusy}>
                                {t('accounts.provision.back')}
                            </QuietButton>
                        )}
                    </div>
                    <div className="flex gap-2">
                        <QuietButton onClick={onCloseAction} disabled={copy.isBusy}>
                            {t('cancel')}
                        </QuietButton>
                        {reviews ? (
                            <MainButton key="save" onClick={copy.handleSave} disabled={copy.isBusy || !copy.canSave}>
                                {t('plans.priceTable.putOnSale')}
                            </MainButton>
                        ) : (
                            <MainButton key="review" type="submit" form={FORM_ID} disabled={copy.isBusy || !copy.canReview}>
                                {t('accounts.provision.review')}
                            </MainButton>
                        )}
                    </div>
                </>
            }
        >
            <PriceTableStep title={title} step={reviews} error={copy.error} text={text} eventTypeName={typeName}>
                {reviews ? (
                    /* A review per event type */
                    <div className="space-y-8">
                        {reviews.map((review) => (
                            <section key={review.eventType} aria-label={typeName(review.eventType)}>
                                <h3 className="mb-3 border-b border-border pb-2 text-base font-semibold text-ink">{typeName(review.eventType)}</h3>
                                <PriceTableReview review={review} text={text} />
                            </section>
                        ))}
                    </div>
                ) : (
                    /* Event types */
                    <form id={FORM_ID} onSubmit={copy.handleReview}>
                        <fieldset disabled={copy.isBusy} className="min-w-0 divide-y divide-border">
                            <legend className="sr-only">{t('plans.priceTable.copy')}</legend>
                            {eventTypes
                                .filter((type) => type.eventTypeKey !== table.eventType)
                                .map((type) => (
                                    <label key={type.eventTypeKey} className="flex min-h-11 cursor-pointer items-center gap-3 text-sm text-ink">
                                        <input
                                            type="checkbox"
                                            value={type.eventTypeKey}
                                            checked={copy.picked.includes(type.eventTypeKey)}
                                            onChange={copy.handlePick}
                                            className="h-4 w-4 accent-primary"
                                        />
                                        {typeName(type.eventTypeKey)}
                                        {!type.isEnabled && (
                                            <span className="rounded-full bg-status-neutral-wash px-2 py-0.5 text-[10px] font-bold text-status-neutral">
                                                {t('eventTypes.disabled')}
                                            </span>
                                        )}
                                    </label>
                                ))}
                        </fieldset>
                    </form>
                )}
            </PriceTableStep>
        </AdminDrawer>
    );
}

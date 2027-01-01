'use client';

import { useQueryClient } from '@tanstack/react-query';
import { useLocale, useTranslations } from 'next-intl';
import { useCallback, useEffect, useMemo, useState } from 'react';

import { adminKeys } from '@/hooks/useAdmin';
import { useAdminLeaveGuard } from '@/hooks/useAdminLeaveGuard';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import { usePriceTableReview, useSavePriceTable } from '@/hooks/usePriceTables';
import { usePriceTableText } from '@/hooks/usePriceTableText';
import type { PriceTableResponseDto } from '@/lib/api/types';
import { changedPriceCount, eventsKeepingSpace } from '@/lib/eventTypePrices';
import { hasPrices, isPriceFormChanged, priceForm, type PriceFormKey, readPriceForm, rebasePriceForm } from '@/lib/priceForm';
import { pricePackages, priceStops } from '@/lib/pricePackages';
import { staleEventTypes } from '@/lib/priceTableText';
import { type PriceTipContext, priceTips, refusalsWithoutField, unreadableTips } from '@/lib/priceTips';
import { hundredthsToTyped } from '@/lib/typedAmount';

// How long typing has to stop before the server is asked.
const REVIEW_DELAY_MS = 350;

// One event type's prices while they are typed. The server works out every package and says what is wrong; nothing is
// calculated here.
export function usePricesTab(table: PriceTableResponseDto) {
    const locale = useLocale();
    const t = useTranslations('AdminPage');
    const queryClient = useQueryClient();
    const text = usePriceTableText(table.currency, table.oldPlans);
    const [base, setBase] = useState(table);
    const [form, setForm] = useState(() => priceForm(table.prices, locale));
    const [lastEdited, setLastEdited] = useState<PriceFormKey | null>(null);
    const [focused, setFocused] = useState<PriceFormKey | null>(null);
    const { mutate, reset: resetSave, error: saveError, isPending: isSaving, isSuccess: isSaved } = useSavePriceTable(table.eventType);

    // Somebody else changed the prices: what is typed here stays, on top of theirs.
    if (base.version !== table.version) {
        setForm(rebasePriceForm(form, base.prices, table.prices, locale));
        setBase(table);
    }

    const read = useMemo(() => readPriceForm(form, base.prices, locale), [base.prices, form, locale]);
    const isEmpty = read.prices !== null && !hasPrices(read.prices);
    const request = useMemo(
        () => (read.prices && hasPrices(read.prices) ? { version: base.version, prices: read.prices } : null),
        [base.version, read.prices],
    );
    const asked = useDebouncedValue(request, REVIEW_DELAY_MS);
    const { data, error: reviewError, isPlaceholderData } = usePriceTableReview(table.eventType, asked);
    const review = isEmpty ? null : (data ?? null);
    // The answer is about exactly what is typed now.
    const isReviewed = request !== null && asked === request && data !== undefined && !isPlaceholderData;

    const staleError = [saveError, reviewError].find((error) => staleEventTypes(error)) ?? null;
    useEffect(() => {
        if (staleError) void queryClient.invalidateQueries({ queryKey: adminKeys.priceTable(table.eventType) });
    }, [queryClient, staleError, table.eventType]);

    const isChanged = isPriceFormChanged(form, base.prices, locale);
    const isOnSale = base.status === 'ON_SALE';
    const count = review ? changedPriceCount(base, review.lines) : 0;

    const tipContext: PriceTipContext = {
        t,
        money: text.money,
        refusalLine: (refusal) => text.refusalLines([refusal])[0],
        examplePrice: hundredthsToTyped(2990, locale),
    };
    const answeredPrices = asked?.prices ?? base.prices;
    const tips = {
        ...priceTips(isEmpty ? read.prices! : answeredPrices, review, lastEdited, tipContext),
        ...unreadableTips(read.unreadable, tipContext),
    };

    const keptSpace = review ? eventsKeepingSpace(review) : 0;
    const handMadeOff = review?.goesOffSale.filter(({ product }) => !product) ?? [];
    const notices = review
        ? [
              handMadeOff.length > 0 && `${t('plans.priceTable.goesOffSale')}: ${handMadeOff.map(text.lineName).join(', ')}.`,
              review.paidEventsWithoutUpgrade > 0 && t('plans.priceTable.notices.noUpgrade', { count: review.paidEventsWithoutUpgrade }),
              keptSpace > 0 && t('eventTypesPage.prices.keepSpace', { count: keptSpace }),
              review.discountCodes.length > 0 && t('plans.priceTable.notices.codes', { count: review.discountCodes.length }),
              review.addons.length > 0 && t('plans.priceTable.notices.addons', { count: review.addons.length }),
          ].filter((line) => line !== false)
        : [];
    const problems = [
        ...(isEmpty && isChanged ? [t('plans.priceTable.refusals.noPrices')] : []),
        ...text.refusalLines(refusalsWithoutField(review?.refusals ?? [])),
        ...(saveError ? text.errorLines(saveError) : reviewError ? text.errorLines(reviewError) : []),
    ];

    const change = useCallback(
        (key: PriceFormKey, value: string) => {
            resetSave();
            setLastEdited(key);
            setForm((now) => ({ ...now, [key]: value }));
        },
        [resetSave],
    );
    const startFrom = useCallback(
        (other: PriceTableResponseDto) => {
            resetSave();
            setLastEdited(null);
            setForm(priceForm(other.prices, locale));
        },
        [locale, resetSave],
    );
    const undo = useCallback(() => {
        resetSave();
        setLastEdited(null);
        setForm(priceForm(base.prices, locale));
    }, [base.prices, locale, resetSave]);
    const save = useCallback(() => {
        if (!request) return;
        mutate(request, {
            onSuccess: (saved) => {
                setBase(saved);
                setForm(priceForm(saved.prices, locale));
                setLastEdited(null);
            },
        });
    }, [locale, mutate, request]);
    const leaveGuard = useAdminLeaveGuard(isChanged, undo);

    return {
        text,
        form,
        tips,
        focused,
        focus: setFocused,
        change,
        startFrom,
        // Nothing to lose: no prices saved, none typed.
        canStartFrom: !hasPrices(base.prices) && !isChanged,
        packages: pricePackages(review?.lines ?? []),
        slider: priceStops(review?.lines ?? []),
        savedRows: isOnSale ? base.rows : [],
        bar: {
            isShown: isChanged || (!isOnSale && request !== null) || isSaving,
            isFirstSale: !isOnSale,
            count,
            notices,
            problems,
            canSave: isReviewed && review !== null && review.refusals.length === 0 && (isChanged || !isOnSale) && !isSaving,
            isSaving,
            undo: isChanged ? undo : null,
            save,
        },
        isSaved: isSaved && !isChanged,
        leaveGuard,
    };
}

export type PricesTabState = ReturnType<typeof usePricesTab>;

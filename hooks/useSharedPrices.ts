'use client';

import { useQueryClient } from '@tanstack/react-query';
import { useLocale, useTranslations } from 'next-intl';
import { useCallback, useEffect, useMemo, useState } from 'react';

import { adminKeys } from '@/hooks/useAdmin';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import { useDiscardGuard } from '@/hooks/useDiscardGuard';
import { usePriceSettingsReview, useSavePriceSettings } from '@/hooks/usePriceTables';
import { usePriceTableText } from '@/hooks/usePriceTableText';
import type { PriceSettingsDto, PriceTableResponseDto } from '@/lib/api/types';
import { staleEventTypes } from '@/lib/priceTableText';
import { refusalsWithoutField } from '@/lib/priceTips';
import {
    isSharedPriceChanged,
    readSharedPriceForm,
    type SharedPriceBlock,
    type SharedPriceFieldInfo,
    sharedPriceFields,
    sharedPriceForm,
    type SharedPriceKey,
    sharedPriceRows,
} from '@/lib/sharedPriceForm';
import { sharedPriceTip, type SharedPriceTipContext, unreadableSharedTip } from '@/lib/sharedPriceTips';
import { hundredthsToTyped } from '@/lib/typedAmount';

const REVIEW_DELAY_MS = 350;

type SharedPricesInput = {
    settings: PriceSettingsDto;
    block: SharedPriceBlock;
    // Of the event types on sale.
    tables: PriceTableResponseDto[];
    eventTypeName: (eventTypeKey: string) => string;
    onCloseAction: () => void;
};

// One block of the numbers every event type shares, while it is typed.
export function useSharedPrices({ settings, block, tables, eventTypeName, onCloseAction }: SharedPricesInput) {
    const locale = useLocale();
    const t = useTranslations('AdminPage');
    const queryClient = useQueryClient();
    const text = usePriceTableText(tables[0]?.currency ?? 'EUR');
    const [form, setForm] = useState(() => sharedPriceForm(settings.prices, block, locale));
    const { mutate, reset: resetSave, error: saveError, isPending: isSaving } = useSavePriceSettings();

    const read = useMemo(() => readSharedPriceForm(form, settings.prices, block), [block, form, settings.prices]);
    const request = useMemo(() => (read.prices ? { version: settings.version, prices: read.prices } : null), [read.prices, settings.version]);
    const asked = useDebouncedValue(request, REVIEW_DELAY_MS);
    const { data: review, error: reviewError, isPlaceholderData } = usePriceSettingsReview(asked);
    const isReviewed = request !== null && asked === request && review !== undefined && !isPlaceholderData;
    const isChanged = read.prices === null || isSharedPriceChanged(read.prices, settings.prices);
    const refusals = review?.types.flatMap((type) => type.refusals) ?? [];

    const staleError = [saveError, reviewError].find((error) => staleEventTypes(error)) ?? null;
    useEffect(() => {
        if (staleError) void queryClient.invalidateQueries({ queryKey: adminKeys.priceSettings });
    }, [queryClient, staleError]);

    const tipContext: SharedPriceTipContext = { t, money: text.money, eventTypeName, examplePrice: hundredthsToTyped(1990, locale) };
    const tipOf = (field: SharedPriceFieldInfo) =>
        read.unreadable.includes(field.key)
            ? unreadableSharedTip(field, tipContext)
            : sharedPriceTip(field, asked?.prices ?? settings.prices, review?.ranges ?? [], tipContext);

    const change = useCallback(
        (key: SharedPriceKey, value: string) => {
            resetSave();
            setForm((now) => ({ ...now, [key]: value }));
        },
        [resetSave],
    );
    const guard = useDiscardGuard(isChanged, onCloseAction);
    const save = () => {
        if (request) mutate(request, { onSuccess: onCloseAction });
    };

    return {
        text,
        fields: sharedPriceFields(block).map((info) => ({ ...info, value: form[info.key] ?? '', tip: tipOf(info) })),
        rows: sharedPriceRows(block, tables, review?.types ?? []),
        problems: [
            ...refusalsWithoutField(refusals).flatMap((refusal) =>
                text.refusalLines([refusal]).map((line) => `${eventTypeName(refusal.eventType)}: ${line}`),
            ),
            ...(saveError ? text.errorLines(saveError, eventTypeName) : reviewError ? text.errorLines(reviewError, eventTypeName) : []),
        ],
        canSave: isReviewed && isChanged && refusals.length === 0 && !isSaving,
        isSaving,
        change,
        save,
        guard,
    };
}

export type SharedPricesState = ReturnType<typeof useSharedPrices>;

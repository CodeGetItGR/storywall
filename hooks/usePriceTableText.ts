'use client';

import { useLocale, useTranslations } from 'next-intl';
import { useMemo } from 'react';

import { usePlanName } from '@/hooks/usePlanName';
import { usePlanProblemText } from '@/hooks/usePlanProblemText';
import { formatGb } from '@/lib/adminEvents';
import { adminErrorMessageKey } from '@/lib/adminUtils';
import type { PriceTableNoticeDto, PriceTableOldPlanDto, PriceTableProduct, PriceTableRefusalDto } from '@/lib/api/types';
import { formatMoney } from '@/lib/billing';
import { priceTableErrorLines, priceTableNoticeLines, priceTableRefusalLines, type PriceTableTextContext } from '@/lib/priceTableText';

type NamedLine = { code: string; name: string | null; product: PriceTableProduct | null; guests: number | null };

// Everything a price table says, in the reader's language. `oldPlans` names the plans a restore talks about.
export function usePriceTableText(currency: string, oldPlans?: PriceTableOldPlanDto[]) {
    const t = useTranslations('AdminPage');
    const tPlans = useTranslations('AdminPage.plans');
    const locale = useLocale();
    const planName = usePlanName();
    const { problemLines } = usePlanProblemText();

    return useMemo(() => {
        const productName = (product: PriceTableProduct, guests: number | null) => planName({ name: product, product, maxMembers: guests });
        // A plan made by hand has only the name typed for it.
        const lineName = (line: NamedLine) => (line.product ? productName(line.product, line.guests) : (line.name ?? line.code));
        const oldPlanName = (code: string) => {
            const plan = oldPlans?.find((candidate) => candidate.code === code);
            return plan ? lineName(plan) : code;
        };
        const ctx: PriceTableTextContext = {
            t: tPlans,
            planName: productName,
            oldPlanName,
            problemLines,
            money: (amountMinor, code) => formatMoney(locale, amountMinor, code),
        };
        return {
            productName,
            lineName,
            money: (amountMinor: number | null, ownCurrency?: string | null) =>
                amountMinor === null ? '—' : formatMoney(locale, amountMinor, ownCurrency ?? currency),
            storage: (bytes: number | null) => (bytes === null ? '—' : formatGb(bytes, locale)),
            count: (value: number) => value.toLocaleString(locale),
            refusalLines: (refusals: PriceTableRefusalDto[]) => priceTableRefusalLines(refusals, ctx),
            noticeLines: (notices: PriceTableNoticeDto[]) => priceTableNoticeLines(notices, ctx),
            // Never empty: an error without a reason of its own gets the usual message.
            errorLines: (error: unknown, eventTypeName?: (eventTypeKey: string) => string) => {
                const lines = priceTableErrorLines(error, ctx, eventTypeName);
                return lines.length > 0 ? lines : [t(`errors.${adminErrorMessageKey(error)}`)];
            },
        };
    }, [currency, locale, oldPlans, planName, problemLines, t, tPlans]);
}

export type PriceTableText = ReturnType<typeof usePriceTableText>;

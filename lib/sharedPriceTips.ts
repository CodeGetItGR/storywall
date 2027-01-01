import type { PriceRangeDto, SharedPricesDto } from '@/lib/api/types';
import type { PriceTip, PriceTipContext } from '@/lib/priceTips';
import type { SharedPriceFieldInfo } from '@/lib/sharedPriceForm';

export type SharedPriceTipContext = Omit<PriceTipContext, 'refusalLine'> & { eventTypeName: (eventTypeKey: string) => string };

export function unreadableSharedTip({ kind, min, max }: SharedPriceFieldInfo, { t, examplePrice }: SharedPriceTipContext): PriceTip {
    const text =
        kind === 'money' ? t('plans.priceTable.invalidPrice', { example: examplePrice }) : t('plans.grid.cell.invalidNumberRange', { min, max });
    return { text, isError: true };
}

// What a shared number says under it: what is wrong with it and which event types stop it, or the numbers that work.
// `prices`: the ones the ranges are about.
export function sharedPriceTip(
    { key, field, kind, max: most }: SharedPriceFieldInfo,
    prices: SharedPricesDto,
    ranges: PriceRangeDto[],
    { t, money, eventTypeName }: SharedPriceTipContext,
): PriceTip | null {
    const range = ranges.find((candidate) => candidate.field === field);
    if (!range) return null;
    const { min, max, refusedBy } = range;
    if (min === null) return { text: t('eventTypesPage.tips.noneWorks'), isError: true };

    const show = (value: number) => (kind === 'money' ? money(value) : `${value}%`);
    const value = prices[key];
    const types = refusedBy.map(eventTypeName).join(', ');
    if (value < min) return { text: t('eventTypesPage.tips.atLeastBecause', { min: show(min), types }), isError: true };
    if (max !== null && value > max) return { text: t('eventTypesPage.tips.atMostBecause', { max: show(max), types }), isError: true };

    if (kind === 'percent') return max === null || max >= most ? null : { text: t('eventTypesPage.tips.worksUpTo', { max }), isError: false };
    const text =
        max === null
            ? t('eventTypesPage.tips.worksFrom', { min: show(min) })
            : t('eventTypesPage.tips.worksBetween', { min: show(min), max: show(max) });
    return { text, isError: false };
}

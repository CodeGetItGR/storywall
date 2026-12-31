import type { PriceRangeDto, PriceTableRefusalDto, PriceTableReviewDto, TypedPricesDto } from '@/lib/api/types';
import { formKeyOf, MAX_GUESTS, missingKeys, PRICE_FORM_KINDS, type PriceFormKey, type PriceFormValues, priceFormValues } from '@/lib/priceForm';

export type PriceTip = { text: string; isError: boolean };
export type PriceTips = Partial<Record<PriceFormKey, PriceTip>>;

// `t` reads AdminPage.
export type PriceTipContext = {
    t: (key: string, values?: Record<string, string | number>) => string;
    money: (amountMinor: number) => string;
    refusalLine: (refusal: PriceTableRefusalDto) => string;
    // A price as the reader types it.
    examplePrice: string;
};

const RANGED_KEYS: readonly PriceFormKey[] = ['invitation', 'qr', 'first', 'add'];
// The highest price that works is worth saying only when it is near the one typed.
const NEAR = 1.5;

// What is wrong with fields that hold something other than their number.
export function unreadableTips(unreadable: PriceFormKey[], { t, examplePrice }: Pick<PriceTipContext, 't' | 'examplePrice'>): PriceTips {
    const text = {
        money: () => t('plans.priceTable.invalidPrice', { example: examplePrice }),
        gb: () => t('plans.grid.cell.invalidStorage'),
        guests: () => t('plans.grid.cell.invalidNumberRange', { min: 1, max: MAX_GUESTS }),
    };
    return Object.fromEntries(unreadable.map((key) => [key, { text: text[PRICE_FORM_KINDS[key]](), isError: true }]));
}

// The price that answers for a clash: the one just typed, or the nearest one to it.
function answeringKey(values: PriceFormValues, lastEdited: PriceFormKey | null): PriceFormKey {
    if (lastEdited && RANGED_KEYS.includes(lastEdited)) return lastEdited;
    if ((lastEdited === 'every' || lastEdited === 'to') && values.add !== null) return 'add';
    return (['first', 'invitation', 'qr'] as const).find((key) => values[key] !== null) ?? 'invitation';
}

// The nearest number that works. Null when this one does, or none would.
function limitText({ min, max }: PriceRangeDto, value: number, t: PriceTipContext['t'], show: (value: number) => string): string | null {
    if (min !== null && value < min) return t('eventTypesPage.tips.atLeast', { min: show(min) });
    if (max !== null && value > max) return t('eventTypesPage.tips.atMost', { max: show(max) });
    return null;
}

function halfTypedTips(values: PriceFormValues, refusals: PriceTableRefusalDto[], { t, refusalLine }: PriceTipContext): PriceTips {
    const tips: PriceTips = {};
    for (const refusal of refusals) {
        if (refusal.code === 'TOO_MANY_SIZES') tips.add = { text: refusalLine(refusal), isError: true };
        if (refusal.code !== 'INCOMPLETE') continue;
        const missing = missingKeys(values, refusal);
        for (const key of missing) tips[key] = { text: refusalLine(refusal), isError: true };
        // The last number doesn't reach even one step.
        if (missing.length === 0 && refusal.field === 'FEED_TO' && values.from !== null && values.every !== null) {
            tips.to = { text: t('eventTypesPage.tips.atLeast', { min: values.from + values.every }), isError: true };
        }
    }
    return tips;
}

// What each field says under it: what is wrong with it, or the prices that work. `review`: the server's answer for
// exactly these prices, null when there is nothing to ask.
export function priceTips(
    prices: TypedPricesDto,
    review: PriceTableReviewDto | null,
    lastEdited: PriceFormKey | null,
    ctx: PriceTipContext,
): PriceTips {
    const { t, money, refusalLine } = ctx;
    const values = priceFormValues(prices);
    const tips = halfTypedTips(values, review?.refusals ?? [], ctx);
    const clash = review?.refusals.find(({ code }) => code === 'MUST_COST_MORE');
    const answering = clash ? answeringKey(values, lastEdited) : null;

    for (const range of review?.ranges ?? []) {
        const key = formKeyOf(range.field);
        const value = key && values[key];
        if (!key || value === null || key === answering || tips[key] || range.min === null) continue;
        const isNear = range.max !== null && range.max <= value * NEAR;
        tips[key] = {
            text: isNear
                ? t('eventTypesPage.tips.worksBetween', { min: money(range.min), max: money(range.max!) })
                : t('eventTypesPage.tips.worksFrom', { min: money(range.min) }),
            isError: false,
        };
    }
    if (clash && answering) {
        const range = review?.ranges.find(({ field }) => formKeyOf(field) === answering);
        const limit = range && limitText(range, values[answering] ?? 0, t, money);
        tips[answering] = { text: [limit, refusalLine(clash)].filter(Boolean).join(' '), isError: true };
    }
    for (const key of ['invitation', 'qr', 'first'] as const) {
        if (values[key] === null) tips[key] ??= { text: t('eventTypesPage.tips.empty'), isError: false };
    }
    return tips;
}

// Reasons no field answers for, such as a price a campaign makes too low.
export function refusalsWithoutField(refusals: PriceTableRefusalDto[]): PriceTableRefusalDto[] {
    const inFields = ['INCOMPLETE', 'TOO_MANY_SIZES', 'MUST_COST_MORE'];
    return refusals.filter(({ code }) => !inFields.includes(code));
}

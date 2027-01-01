import { ERROR_CODES, getErrorCode, getErrorDetail } from '@/lib/api/errors';
import type { PlanProblemDto, PriceTableProduct, PriceTableRefusalDto } from '@/lib/api/types';

// What a price table's codes need to become sentences. `t` reads AdminPage.plans.
export type PriceTableTextContext = {
    t: (key: string, values?: Record<string, string | number>) => string;
    planName: (product: PriceTableProduct, guests: number | null) => string;
    oldPlanName: (code: string) => string;
    problemLines: (problems: PlanProblemDto[]) => string[];
    money: (amountMinor: number, currency: string) => string;
};

// Both prices of a table are for 12 months.
const MONTHS = 12;

function refusalLine(refusal: PriceTableRefusalDto, ctx: PriceTableTextContext): string[] {
    const { t, money } = ctx;
    const plan = refusal.product ? ctx.planName(refusal.product, refusal.guests) : refusal.planCode ? ctx.oldPlanName(refusal.planCode) : '';
    const other = refusal.otherProduct ? ctx.planName(refusal.otherProduct, refusal.otherGuests) : '';
    const amount = refusal.minimumAmountMinor !== null && refusal.currency ? money(refusal.minimumAmountMinor, refusal.currency) : '';
    switch (refusal.code) {
        case 'NO_PRICES':
            return [t('priceTable.refusals.noPrices')];
        case 'PRODUCT_NOT_AVAILABLE':
            return [t('priceTable.refusals.productNotAvailable', { product: plan })];
        case 'INCOMPLETE':
            return [t('priceTable.refusals.incomplete')];
        case 'TOO_MANY_SIZES':
            return [t('priceTable.refusals.tooManySizes')];
        case 'PRICE_TOO_LOW': {
            const what = refusal.kind === 'EXTENSION' ? `${plan}, ${t('priceTable.columns.extension')}` : plan;
            return [`${what}: ${t('problems.priceTooLow', { months: MONTHS, amount })}`];
        }
        case 'CAMPAIGN_PRICE_TOO_LOW':
            return [t('priceTable.refusals.campaignTooLow', { campaign: refusal.campaignName ?? '', plan, amount })];
        case 'MUST_COST_MORE':
            // Next to itself: a size for more guests that isn't dearer.
            if (refusal.product === refusal.otherProduct) return [t('priceTable.refusals.moreGuestsCostMore')];
            return [t('priceTable.refusals.mustCostMore', { plan, other })];
        case 'NO_OLD_PLANS':
            return [t('priceTable.refusals.noOldPlans')];
        case 'OLD_PLAN_NOT_SELLABLE':
            return [t('priceTable.refusals.oldPlanNotSellable', { plan }), ...ctx.problemLines(refusal.problems ?? [])];
        default:
            // A code this version doesn't know yet still stops the save, so it has to show.
            return [refusal.code];
    }
}

export function priceTableRefusalLines(refusals: PriceTableRefusalDto[], ctx: PriceTableTextContext): string[] {
    return [...new Set(refusals.flatMap((refusal) => refusalLine(refusal, ctx)))];
}

// 409 5236: the event types that changed since they were read. Null for any other error.
export function staleEventTypes(error: unknown): string[] | null {
    if (getErrorCode(error) !== ERROR_CODES.PRICE_TABLE_STALE) return null;
    const eventTypes = getErrorDetail(error, 'eventTypes');
    return Array.isArray(eventTypes) ? (eventTypes as string[]) : [];
}

// Why a price table request was refused. Empty when the server gives no reason of its own.
// `eventTypeName`: the shared prices can be refused for several event types, so each reason starts with its own.
export function priceTableErrorLines(error: unknown, ctx: PriceTableTextContext, eventTypeName?: (eventTypeKey: string) => string): string[] {
    if (staleEventTypes(error)) return [ctx.t('priceTable.stale')];
    if (getErrorCode(error) !== ERROR_CODES.PRICE_TABLE_REFUSED) return [];
    const refusals = getErrorDetail(error, 'refusals');
    if (!Array.isArray(refusals)) return [];
    if (!eventTypeName) return priceTableRefusalLines(refusals as PriceTableRefusalDto[], ctx);
    const lines = (refusals as PriceTableRefusalDto[]).flatMap((refusal) =>
        refusalLine(refusal, ctx).map((line) => `${eventTypeName(refusal.eventType)}: ${line}`),
    );
    return [...new Set(lines)];
}

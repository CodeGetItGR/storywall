import { ERROR_CODES, getErrorCode, getErrorDetail } from '@/lib/api/errors';
import type { PlanProblemDto, PriceTableNoticeDto, PriceTableProduct, PriceTableRefusalDto } from '@/lib/api/types';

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
        case 'STORAGE_MISSING':
            return [t('priceTable.refusals.storageMissing', { plan })];
        case 'GUESTS_INVALID':
            return [t('priceTable.refusals.guestsInvalid')];
        case 'PRICE_TOO_LOW': {
            const what = refusal.kind === 'EXTENSION' ? `${plan}, ${t('priceTable.columns.extension')}` : plan;
            return [`${what}: ${t('problems.priceTooLow', { months: MONTHS, amount })}`];
        }
        case 'CAMPAIGN_PRICE_TOO_LOW':
            return [t('priceTable.refusals.campaignTooLow', { campaign: refusal.campaignName ?? '', plan, amount })];
        case 'MUST_COST_MORE':
            return [t('priceTable.refusals.mustCostMore', { plan, other })];
        case 'NEEDS_MORE_STORAGE':
            return [t('priceTable.refusals.needsMoreStorage', { plan, other })];
        case 'NO_OLD_PLANS':
            return [t('priceTable.refusals.noOldPlans')];
        case 'OLD_PLAN_NOT_SELLABLE':
            return [t('priceTable.refusals.oldPlanNotSellable', { plan }), ...ctx.problemLines(refusal.problems ?? [])];
        case 'NOTHING_TO_COPY':
            return [t('priceTable.refusals.nothingToCopy')];
        default:
            // A code this version doesn't know yet still stops the save, so it has to show.
            return [refusal.code];
    }
}

export function priceTableRefusalLines(refusals: PriceTableRefusalDto[], ctx: PriceTableTextContext): string[] {
    return [...new Set(refusals.flatMap((refusal) => refusalLine(refusal, ctx)))];
}

// None of these stops a save. A code this version doesn't know is left out.
export function priceTableNoticeLines(notices: PriceTableNoticeDto[], ctx: PriceTableTextContext): string[] {
    const { t, planName } = ctx;
    const lines = notices.flatMap(({ code, product, guests, count }) => {
        if (code === 'NO_PRICE' && product) return [t('priceTable.notices.noPrice', { product: planName(product, guests) })];
        if (code === 'ALL_NOT_CHEAPER') return [t('priceTable.notices.allNotCheaper', { product: planName('ALL', guests) })];
        if (code === 'PAID_EVENTS_WITHOUT_UPGRADE' && count !== null) return [t('priceTable.notices.noUpgrade', { count })];
        return [];
    });
    const noExtension = notices.flatMap(({ code, product, guests }) => (code === 'NO_EXTENSION_PRICE' && product ? [planName(product, guests)] : []));
    if (noExtension.length > 0) lines.push(t('priceTable.notices.noExtension', { products: noExtension.join('; ') }));
    return [...new Set(lines)];
}

// 409 5236: the event types that changed since they were read. Null for any other error.
export function staleEventTypes(error: unknown): string[] | null {
    if (getErrorCode(error) !== ERROR_CODES.PRICE_TABLE_STALE) return null;
    const eventTypes = getErrorDetail(error, 'eventTypes');
    return Array.isArray(eventTypes) ? (eventTypes as string[]) : [];
}

// Why a price table request was refused. Empty when the server gives no reason of its own.
// `eventTypeName`: a copy can be refused for several event types, so each reason starts with its own.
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

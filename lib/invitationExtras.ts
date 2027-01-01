import type { ModuleKey, PaidServiceResponseDto, PlanTierResponseDto, UpgradeOptionResponseDto } from '@/lib/api/types';
import { moduleOfBlock } from '@/lib/feedModuleBlocks';
import type { InvitationDocument } from '@/lib/invitation/document';
import type { FeedModuleKey } from '@/lib/invitation/sections';
import { getOptionPriceDetails, liveInitialOptions } from '@/lib/planTiers';
import { productPicks, type SoldPlan } from '@/lib/productPicks';
import { SAVE_MY_DATE_MODULE_KEY } from '@/lib/saveMyDateRelease';
import { isIncluded, pickedPrice, SINGLE_PRODUCTS, type SingleProduct } from '@/lib/site/combinations';
import { parseSiteProduct, planProduct } from '@/lib/site/products';

// The invitation is one plan, and a few extras cost more (owner, 2026-12-31). Behind it each mix is a plan of its own in
// the price table, so what is stored, extended and refunded is that plan. An extra's price is what its plan costs over the
// invitation alone; one nobody priced isn't offered. A paid section or tool later is one more row here.

export type PricedExtraId = 'qr' | 'wishbook' | 'socialFeed';

type PricedExtraRule = { id: PricedExtraId; module: ModuleKey; bringsAll?: boolean };

// In the order they are offered. bringsAll: picking it is the full package, with every other extra in it.
export const PRICED_EXTRAS: readonly PricedExtraRule[] = [
    { id: 'qr', module: 'gallery' },
    { id: 'wishbook', module: 'wishbook' },
    { id: 'socialFeed', module: 'posts', bringsAll: true },
];

// What each is bought alone as.
export const EXTRA_PRODUCT: Record<PricedExtraId, SingleProduct> = { qr: 'QR', wishbook: 'WISHBOOK', socialFeed: 'FEED' };

export const extrasOfProducts = (products: readonly SingleProduct[]): PricedExtraId[] =>
    PRICED_EXTRAS.map(({ id }) => id).filter((id) => products.includes(EXTRA_PRODUCT[id]));

// The length the landing page's button names its price for.
const DEFAULT_MONTHS = 12;

export type PricedExtra = {
    id: PricedExtraId;
    // included: it comes with something else that is picked.
    state: 'offered' | 'picked' | 'included';
    // What it adds to the invitation alone. Never less than what a tap on it adds now. From a price table: what it costs
    // alone.
    amountMinor: number;
    currency: string;
    // The lowest of its prices.
    from?: boolean;
};

export type InvitationExtras = {
    base: PlanTierResponseDto;
    // What is bought: the cheapest with everything picked.
    plan: PlanTierResponseDto;
    months: number;
    // As asked for, without what can't be bought any more.
    picked: PricedExtraId[];
    extras: PricedExtra[];
    baseMinor: number;
    totalMinor: number;
    // What the total leaves off the prices shown.
    savingMinor: number;
    currency: string;
};

type Plans = readonly PlanTierResponseDto[];
type Contents = Pick<PlanTierResponseDto, 'moduleKeys'>;

const hasInvitation = (plan: Contents) => plan.moduleKeys.includes(SAVE_MY_DATE_MODULE_KEY);
// One made by hand with an extra already in it isn't what the others are measured against.
const isAlone = (plan: PlanTierResponseDto) =>
    hasInvitation(plan) && planProduct(plan) === 'INVITATION' && !PRICED_EXTRAS.some(({ module }) => plan.moduleKeys.includes(module));
const inOrder = (ids: readonly PricedExtraId[]) => PRICED_EXTRAS.map(({ id }) => id).filter((id) => ids.includes(id));
const bringsAll = (id: PricedExtraId) => PRICED_EXTRAS.some((rule) => rule.id === id && rule.bringsAll);

export function extraModuleKey(id: PricedExtraId): ModuleKey {
    return PRICED_EXTRAS.find((rule) => rule.id === id)!.module;
}

// What the design shows on the page and what was picked beside it. A tool's block on show is its extra picked.
export function pickedExtras(document: InvitationDocument, flags: readonly PricedExtraId[]): PricedExtraId[] {
    const shown = new Set(document.sections.flatMap((section) => (section.visible && moduleOfBlock(section)) || []));
    return PRICED_EXTRAS.filter(({ id, module }) => flags.includes(id) || shown.has(module as FeedModuleKey)).map(({ id }) => id);
}

// The extras a plan has over the base.
function contentsOf(plan: Contents, base: Contents): PricedExtraId[] {
    return PRICED_EXTRAS.filter(({ module }) => plan.moduleKeys.includes(module) && !base.moduleKeys.includes(module)).map(({ id }) => id);
}

// An extra is on sale by itself, or as the full package. One that only the package brings isn't offered next to it.
function isSold(id: PricedExtraId, plans: Plans, base: Contents): boolean {
    return plans.some((plan) => {
        const contents = contentsOf(plan, base);
        return contents.includes(id) && (contents.length === 1 || bringsAll(id));
    });
}

function priceAt(plan: PlanTierResponseDto, months: number) {
    const option = liveInitialOptions(plan).find((entry) => entry.months === months);
    return option ? getOptionPriceDetails(plan, option) : null;
}
const amountAt = (plan: PlanTierResponseDto, months: number) => priceAt(plan, months)?.amountMinor ?? Infinity;

function cheapestAt(plans: Plans, months: number): PlanTierResponseDto | undefined {
    return plans
        .filter((plan) => priceAt(plan, months))
        .reduce<PlanTierResponseDto | undefined>(
            (lowest, plan) => (!lowest || amountAt(plan, months) < amountAt(lowest, months) ? plan : lowest),
            undefined,
        );
}

// The length asked for while the invitation is sold for it, else its shortest.
function lengthOf(plans: Plans, wanted: number): number | null {
    const months = plans.filter(isAlone).flatMap((plan) => liveInitialOptions(plan).map((option) => option.months));
    if (months.length === 0) return null;
    return months.includes(wanted) ? wanted : Math.min(...months);
}

export function invitationBase(plans: Plans, wanted = DEFAULT_MONTHS): PlanTierResponseDto | undefined {
    const months = lengthOf(plans, wanted);
    return months === null ? undefined : cheapestAt(plans.filter(isAlone), months);
}

// Whether a plan can stand in for the cheapest one: both the full package, or both with the same extras.
function isSameMix(kept: PricedExtraId[], cheapest: PricedExtraId[], picked: PricedExtraId[]): boolean {
    if (cheapest.length === 0) return false;
    if (kept.some(bringsAll) && cheapest.some(bringsAll)) return picked.every((id) => kept.includes(id));
    return kept.join() === cheapest.join();
}

type ExtrasOptions = {
    months?: number;
    // The plan to stay on while it has what is picked: another size of the full package, also one made by hand with other
    // tools, or the same mix.
    keep?: PlanTierResponseDto;
};

// The invitation of one event type with its extras, their prices and the total. plans: that type's, on sale. null where the
// invitation alone isn't sold.
export function invitationExtras(
    plans: Plans,
    asked: readonly PricedExtraId[],
    { months: wanted = DEFAULT_MONTHS, keep }: ExtrasOptions = {},
): InvitationExtras | null {
    const months = lengthOf(plans, wanted);
    const base = invitationBase(plans, wanted);
    const basePrice = base && months !== null ? priceAt(base, months) : null;
    if (!base || months === null || !basePrice) return null;

    const { currency } = basePrice;
    const priced = plans.filter((plan) => hasInvitation(plan) && priceAt(plan, months)?.currency === currency);
    const fitting = (ids: readonly PricedExtraId[]) =>
        ids.length === 0
            ? base
            : cheapestAt(
                  priced.filter((plan) => ids.every((id) => contentsOf(plan, base).includes(id))),
                  months,
              );

    const sold = inOrder(PRICED_EXTRAS.map(({ id }) => id).filter((id) => isSold(id, priced, base)));
    const picked = sold.filter((id) => asked.includes(id)).reduce<PricedExtraId[]>((kept, id) => (fitting([...kept, id]) ? [...kept, id] : kept), []);

    const cheapest = fitting(picked) ?? base;
    const cheapestContents = contentsOf(cheapest, base);
    const plan = keep && priced.includes(keep) && isSameMix(contentsOf(keep, base), cheapestContents, picked) ? keep : cheapest;
    const contents = contentsOf(plan, base);
    const packaged = picked.some(bringsAll);

    const totalMinor = amountAt(plan, months);

    const extras = sold.flatMap((id): PricedExtra[] => {
        const withIt = fitting([...picked, id]);
        if (!withIt) return [];
        const isPicked = picked.includes(id) && (!packaged || bringsAll(id));
        // The package costs what its picked size does.
        const own = bringsAll(id) && contents.includes(id) ? plan : fitting([id]);
        const alone = own ? Math.max(0, amountAt(own, months) - basePrice.amountMinor) : 0;
        const state = isPicked ? 'picked' : contents.includes(id) ? 'included' : 'offered';
        // Two together can have no price of their own, and then cost what the next bigger plan does.
        const amountMinor = state === 'offered' ? Math.max(alone, amountAt(withIt, months) - totalMinor) : alone;
        return [{ id, state, amountMinor, currency }];
    });

    const chosen = extras.filter(({ state }) => state === 'picked');
    const difference = totalMinor - chosen.reduce((sum, { amountMinor }) => sum + amountMinor, basePrice.amountMinor);
    // Two that cost more together than apart: the last one carries the rest, so the lines always make the total.
    const last = chosen.at(-1);
    if (last && difference > 0) last.amountMinor += difference;

    return { base, plan, months, picked, extras, baseMinor: basePrice.amountMinor, totalMinor, savingMinor: Math.max(0, -difference), currency };
}

// What is picked on someone who has this plan.
export function extrasOfPlan(plans: Plans, plan: PlanTierResponseDto): PricedExtraId[] {
    const base = invitationBase(plans);
    if (!base) return [];
    const contents = contentsOf(plan, base);
    return contents.find(bringsAll) ? contents.filter(bringsAll) : contents;
}

export function toggleExtra(picked: readonly PricedExtraId[], id: PricedExtraId): PricedExtraId[] {
    return inOrder(picked.includes(id) ? picked.filter((entry) => entry !== id) : [...picked, id]);
}

// Whether ticking its extras leads to this plan, for a length it is sold for.
function isReached(plans: Plans, plan: PlanTierResponseDto, contents: PricedExtraId[]): boolean {
    return liveInitialOptions(plan).some(({ months }) => invitationExtras(plans, contents, { months })?.plan === plan);
}

// The plans that are the invitation with some of its extras, which the create screen sells as one. What would be lost here
// stays a product of its own: a mix no tick can reach, one made by hand that costs more than the same from another plan,
// and a plan in another currency or for a length the invitation isn't sold for. A mix of the price table that costs more
// than the full package is the full package.
export function invitationVariants(plans: Plans): PlanTierResponseDto[] {
    const base = invitationBase(plans);
    if (!base) return [];
    const lengths = new Set(plans.filter(isAlone).flatMap((plan) => liveInitialOptions(plan).map(({ months }) => months)));
    const mixes = plans.filter(
        (plan) =>
            hasInvitation(plan) &&
            plan.priceCurrency === base.priceCurrency &&
            liveInitialOptions(plan).every(({ months }) => lengths.has(months)),
    );
    return mixes.filter((plan) => {
        const contents = contentsOf(plan, base);
        if (contents.some(bringsAll)) return true;
        return contents.every((id) => isSold(id, mixes, base)) && (parseSiteProduct(plan.product) !== null || isReached(mixes, plan, contents));
    });
}

// --- An event that is paid ------------------------------------------------------------------------------------------

type UpgradeOffer = Pick<UpgradeOptionResponseDto, 'planTierCode' | 'currency'> & {
    options: Pick<UpgradeOptionResponseDto['options'][number], 'coverageOptionId' | 'months' | 'payableAmountMinor'>[];
};

// A tool's add-on, sold on the event's plan.
type AddonOffer = Pick<PaidServiceResponseDto, 'code' | 'grantsModuleKey' | 'priceAmountMinor' | 'priceCurrency'>;

// Paid as an upgrade to a bigger plan, or as an add-on.
export type UpgradeExtra = { id: PricedExtraId; amountMinor: number; currency: string } & (
    { planCode: string; optionId: string } | { addonCode: string }
);

// What a host can still add, at what they pay now: the cheapest upgrade that has it and everything the event has, for the
// shortest length, or the tool's add-on where that costs no more. Social Feed is the full package, so never an add-on, and
// an event that has it is offered nothing. owned: the event's plan's tools. plans: where an offered plan's contents are
// read; one made by hand isn't an extra's price. Where the full package costs less than one extra, it is what that extra
// buys.
export function upgradeExtras(
    owned: readonly string[],
    offers: readonly UpgradeOffer[],
    plans: Plans,
    addons: readonly AddonOffer[] = [],
): UpgradeExtra[] {
    if (!owned.includes(SAVE_MY_DATE_MODULE_KEY) || PRICED_EXTRAS.some((rule) => rule.bringsAll && owned.includes(rule.module))) return [];
    const current: Contents = { moduleKeys: [...owned] };
    const known = offers.flatMap(({ planTierCode, currency, options }) => {
        const plan = plans.find(({ code }) => code === planTierCode);
        const shortest = options.toSorted((left, right) => left.months - right.months)[0];
        if (!plan || !parseSiteProduct(plan.product) || !shortest || !owned.every((key) => plan.moduleKeys.includes(key))) return [];
        return [
            {
                contents: contentsOf(plan, current),
                amountMinor: shortest.payableAmountMinor,
                currency,
                planCode: planTierCode,
                optionId: shortest.coverageOptionId,
            },
        ];
    });
    return PRICED_EXTRAS.flatMap(({ id, module }): UpgradeExtra[] => {
        const addon = bringsAll(id) ? undefined : addons.find(({ grantsModuleKey }) => grantsModuleKey === module);
        const having = known.filter(({ contents }) => contents.includes(id));
        if (!addon && !having.some(({ contents }) => contents.length === 1 || bringsAll(id))) return [];
        const [found] = having
            .filter(({ contents }) => contents.length === 1 || contents.some(bringsAll))
            .toSorted((left, right) => left.amountMinor - right.amountMinor);
        if (addon && (!found || addon.priceAmountMinor <= found.amountMinor))
            return [{ id, amountMinor: addon.priceAmountMinor, currency: addon.priceCurrency, addonCode: addon.code }];
        return found ? [{ id, amountMinor: found.amountMinor, currency: found.currency, planCode: found.planCode, optionId: found.optionId }] : [];
    });
}

// --- From a price table ---------------------------------------------------------------------------------------------------

export type ExtrasTotal = { discountMinor: number; totalMinor: number; currency: string; from: boolean };

// The invitation's extras where everything comes from a price table: each at its own price, and what they and the
// invitation cost together. The total is null until one is picked. How many guests Social Feed is for is picked at
// Publish, so until then its price is the lowest.
export function tableExtras(sold: readonly SoldPlan[], asked: readonly PricedExtraId[]): { extras: PricedExtra[]; total: ExtrasTotal | null } {
    const wanted: SingleProduct[] = ['INVITATION', ...asked.map((id) => EXTRA_PRODUCT[id])];
    const onSale = productPicks(sold, wanted, null);
    const picked = SINGLE_PRODUCTS.filter(
        (product) => wanted.includes(product) && !isIncluded(product, wanted) && onSale.some((entry) => entry.product === product),
    );
    const extras = onSale.flatMap(({ product, state, amountMinor, currency, from }): PricedExtra[] =>
        extrasOfProducts([product]).map((id) => ({ id, state, amountMinor, currency, from })),
    );
    const price = picked.length > 1 ? pickedPrice(sold, picked, null) : null;
    return {
        extras: inOrder(extras.map(({ id }) => id)).map((id) => extras.find((extra) => extra.id === id)!),
        total: price && {
            discountMinor: price.discountMinor,
            totalMinor: price.sold.amountMinor,
            currency: price.sold.currency,
            from: onSale.some((entry) => picked.includes(entry.product) && entry.from),
        },
    };
}

// --- As the guide and the "Add section" sheet list them ------------------------------------------------------------------

export type PricedExtraItem = {
    id: PricedExtraId;
    // null: it comes with something else that is picked.
    amountMinor: number | null;
    currency: string;
    from?: boolean;
    checked: boolean;
    // It is in already, with nothing of its own to add to the page.
    isLocked: boolean;
};

// The guest book is a section: it is checked while it is on the page, also when it comes with Social Feed.
export function pricedExtraItems({ extras }: Pick<InvitationExtras, 'extras'>, document: InvitationDocument): PricedExtraItem[] {
    const onPage = pickedExtras(document, []);
    return extras.map(({ id, state, amountMinor, currency, from }) => ({
        id,
        amountMinor: state === 'included' ? null : amountMinor,
        currency,
        ...(from !== undefined && { from }),
        checked: id === 'wishbook' ? onPage.includes(id) : state !== 'offered',
        isLocked: id !== 'wishbook' && state === 'included',
    }));
}

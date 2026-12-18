import type { BusinessOverviewDto, PartnerBrandingDto, PartnerPortalResponseDto, PartnerRole, PartnerTierProgressDto, VendorCapability } from '@/lib/api/types';
import { formatDate } from '@/lib/datetime';
import { type PartnerBalance, partnerBalances, partnerPortalBlock } from '@/lib/partnerPortal';
import type { VendorTool } from '@/lib/vendorPages';
import { capabilitiesOfType } from '@/lib/vendors';

export type BusinessInsightKey = 'events' | 'guests' | 'proViews' | 'postViewers' | 'cardTaps' | 'listTaps';

// Whether there is anything to count yet: a total above zero, or a month with views.
export function businessHasNumbers(overview: BusinessOverviewDto): boolean {
    const totals = Object.values(overview.totals).some((value) => (value ?? 0) > 0);
    return totals || (overview.trend?.some((point) => point.views > 0) ?? false);
}

// The counts the insights strip shows, in order. Partners get the views and card taps too.
export function businessInsightKeys(overview: BusinessOverviewDto): BusinessInsightKey[] {
    if (!overview.partner) return ['events', 'guests', 'listTaps'];
    return ['events', 'guests', 'proViews', 'postViewers', 'cardTaps', 'listTaps'];
}

// Which optional parts the page shows. A part with nothing to show is left out, not drawn empty.
export function businessSections(overview: BusinessOverviewDto, cardPreview: PartnerBrandingDto | null) {
    return {
        printPrices: overview.vendorType === 'PHOTOGRAPHER',
        feedCard: overview.partner && cardPreview !== null,
        // The one "Become a partner" link on the page; the server decides when it shows.
        partnerPrompt: overview.showPartnerPrompt,
    };
}

// The services a business gets, one row each. Each opens its own sheet, except the ones not built yet.
export type BusinessService = 'inquiries' | 'printPrices' | 'reach' | 'feedCard' | 'discount';
export type BusinessComingSoon = 'printKit' | 'eventPacks';

// What a row shows on its right: the "New" pill, a plain count, a view count, an amount owed, or "For partners".
export type BusinessServiceValue =
    | { kind: 'new' }
    | { kind: 'count'; count: number }
    | { kind: 'views'; count: number }
    | { kind: 'owed'; minor: number; currency: string }
    | { kind: 'partnersOnly' }
    | null;

export type BusinessServiceRow =
    | { key: BusinessService; value: BusinessServiceValue; opens: 'sheet' | 'becomePartner' | null }
    | { key: BusinessComingSoon; value: null; opens: null; comingSoon: true };

// The rows in order. Non-partners see partner rows marked "For partners": the ones with a locked sample (inquiries,
// print prices) still open it; the others open "Become a partner" when the server offers it, else nothing.
export function businessServiceRows(
    overview: BusinessOverviewDto,
    data: {
        sections: ReturnType<typeof businessSections>;
        hasNewInquiry: boolean;
        priceCount: number;
        earnings: BusinessEarnings;
    },
): BusinessServiceRow[] {
    const { partner } = overview;
    const { sections } = data;
    const locked = { kind: 'partnersOnly' } as const;
    const lockedOpens = sections.partnerPrompt ? 'becomePartner' : null;
    const rows: BusinessServiceRow[] = [];

    rows.push({ key: 'inquiries', value: partner ? (data.hasNewInquiry ? { kind: 'new' } : null) : locked, opens: 'sheet' });
    if (sections.printPrices) {
        rows.push({ key: 'printPrices', value: partner ? (data.priceCount > 0 ? { kind: 'count', count: data.priceCount } : null) : locked, opens: 'sheet' });
    }
    rows.push({ key: 'reach', value: partner ? { kind: 'views', count: overview.totals.proViews ?? 0 } : null, opens: 'sheet' });
    if (sections.feedCard) rows.push({ key: 'feedCard', value: null, opens: 'sheet' });
    else if (!partner) rows.push({ key: 'feedCard', value: locked, opens: lockedOpens });
    rows.push(partner ? { key: 'discount', value: owedValue(data.earnings), opens: 'sheet' } : { key: 'discount', value: locked, opens: lockedOpens });
    rows.push({ key: 'printKit', value: null, opens: null, comingSoon: true });
    rows.push({ key: 'eventPacks', value: null, opens: null, comingSoon: true });
    return rows;
}

// The rows in the order a non-partner reads them: what they can use, then the partner ones (locked), then what isn't
// out yet. A partner has no locked rows.
export function groupServiceRows(rows: BusinessServiceRow[]) {
    const isLocked = (row: BusinessServiceRow) => row.value?.kind === 'partnersOnly';
    return {
        available: rows.filter((row) => !('comingSoon' in row) && !isLocked(row)),
        locked: rows.filter(isLocked),
        comingSoon: rows.filter((row) => 'comingSoon' in row),
    };
}

// What the partner is still owed, once it has loaded and is above zero. The first currency is the main one.
function owedValue(earnings: BusinessEarnings): BusinessServiceValue {
    if (earnings.state !== 'ready') return null;
    const balance = earnings.balances.find((entry) => entry.owedMinor > 0);
    return balance ? { kind: 'owed', minor: balance.owedMinor, currency: balance.currency } : null;
}

// The tools a vendor type gets inside each event, in the order the event page lists them.
export type BusinessEventTool = Exclude<VendorTool, 'included'>;
const EVENT_TOOLS: { tool: BusinessEventTool; capability: VendorCapability }[] = [
    { tool: 'proAlbum', capability: 'PRO_ALBUM' },
    { tool: 'sneakPeek', capability: 'SNEAK_PEEK' },
    { tool: 'prints', capability: 'PRINT_PICKS' },
    { tool: 'schedule', capability: 'SCHEDULE_EDIT' },
    { tool: 'announce', capability: 'ANNOUNCE' },
    { tool: 'rsvpReport', capability: 'RSVP_REPORT' },
    { tool: 'shareLinks', capability: 'QR_READ' },
    { tool: 'liveRequests', capability: 'SONG_REQUESTS' },
];

export function businessEventTools(vendorType: PartnerRole | null | undefined): BusinessEventTool[] {
    if (!vendorType) return [];
    const capabilities = capabilitiesOfType(vendorType);
    return EVENT_TOOLS.filter((entry) => capabilities.includes(entry.capability)).map((entry) => entry.tool);
}

// An event's date as a day and short month for its date tile, formatted like the event dates elsewhere on the page.
export function eventDateTile(locale: string, startAt: string | null): { day: string; month: string } | null {
    if (!startAt) return null;
    const day = formatDate(locale, startAt, { day: 'numeric' });
    if (!day) return null;
    return { day, month: formatDate(locale, startAt, { month: 'short' }).replace('.', '') };
}

// "2026-10" → "Oct" / "Οκτ". The month is a calendar month, so UTC keeps it from shifting.
export function monthLabel(locale: string, month: string): string {
    return new Intl.DateTimeFormat(locale, { month: 'short', timeZone: 'UTC' }).format(new Date(`${month}-01T00:00:00Z`));
}

// "2026-10" → "October 2026" / "Οκτώβριος 2026", for reading out.
export function monthYearLabel(locale: string, month: string): string {
    return new Intl.DateTimeFormat(locale, { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(`${month}-01T00:00:00Z`));
}

// "June 2026: 0, July 2026: 120, …" for the trend chart's accessible label, in the locale's list style.
export function trendListLabel(locale: string, trend: { month: string; views: number }[], point: (month: string, views: number) => string): string {
    const items = trend.map((entry) => point(monthYearLabel(locale, entry.month), entry.views));
    return new Intl.ListFormat(locale, { style: 'short', type: 'unit' }).format(items);
}

// Parts another page can link to with ?section=…: the page opens that part's sheet on arrival.
export type BusinessPageSection = 'printPrices';

export function isBusinessPageSection(value: string | null | undefined): value is BusinessPageSection {
    return value === 'printPrices';
}

// Where the partner's earnings stand in the top card. 'hidden' for non-partners.
export type BusinessEarnings =
    | { state: 'hidden' | 'loading' | 'notVerified' | 'notLinked' | 'failed' }
    | { state: 'ready'; balances: PartnerBalance[]; tierProgress: PartnerTierProgressDto | null };

export function businessEarnings(
    partner: boolean,
    portal: { data?: PartnerPortalResponseDto; error: unknown; isLoading: boolean },
): BusinessEarnings {
    if (!partner) return { state: 'hidden' };
    if (portal.data) return { state: 'ready', balances: partnerBalances(portal.data.totals), tierProgress: portal.data.tierProgress };
    if (portal.isLoading) return { state: 'loading' };
    if (portal.error) return { state: partnerPortalBlock(portal.error) ?? 'failed' };
    return { state: 'loading' };
}

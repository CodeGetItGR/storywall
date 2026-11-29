import { describe, expect, it } from 'vitest';

import { ApiError } from '@/lib/api/client';
import { ERROR_CODES } from '@/lib/api/errors';
import type { BusinessOverviewDto } from '@/lib/api/types';
import type { PartnerPortalResponseDto } from '@/lib/api/types';
import {
    businessEarnings,
    businessEventTools,
    businessHasNumbers,
    businessInsightKeys,
    businessSections,
    businessServiceRows,
    eventDateTile,
    groupServiceRows,
    monthLabel,
    trendListLabel,
} from '@/lib/business';

const base: BusinessOverviewDto = {
    partner: false,
    showPartnerPrompt: false,
    vendorType: 'MUSIC',
    totals: { events: 2, guests: 40, listTaps: 3 },
};

describe('businessInsightKeys', () => {
    it('gives a vendor three counts', () => {
        expect(businessInsightKeys(base)).toEqual(['events', 'guests', 'listTaps']);
    });

    it('gives a partner six', () => {
        const partner = { ...base, partner: true, totals: { ...base.totals, proViews: 5, postViewers: 2, cardTaps: 1 } };
        expect(businessInsightKeys(partner)).toEqual(['events', 'guests', 'proViews', 'postViewers', 'cardTaps', 'listTaps']);
    });
});

describe('businessSections', () => {
    it('shows print prices only to photographers', () => {
        expect(businessSections(base, null).printPrices).toBe(false);
        expect(businessSections({ ...base, vendorType: 'PHOTOGRAPHER' }, null).printPrices).toBe(true);
    });

    it('shows the feed card only when the partner has one', () => {
        expect(businessSections({ ...base, partner: true }, null).feedCard).toBe(false);
        expect(businessSections({ ...base, partner: true }, { variant: 'FEATURE_CARD' } as never).feedCard).toBe(true);
    });

    it('shows the partner prompt only when the server says so', () => {
        expect(businessSections(base, null).partnerPrompt).toBe(false);
        expect(businessSections({ ...base, showPartnerPrompt: true }, null).partnerPrompt).toBe(true);
    });
});

describe('businessServiceRows', () => {
    const rows = (overview: BusinessOverviewDto, data: Partial<Parameters<typeof businessServiceRows>[1]> = {}) =>
        businessServiceRows(overview, {
            sections: businessSections(overview, null),
            hasNewInquiry: false,
            priceCount: 0,
            earnings: { state: 'hidden' },
            ...data,
        });
    const keys = (list: ReturnType<typeof businessServiceRows>) => list.map((row) => row.key);
    const partner: BusinessOverviewDto = { ...base, partner: true, vendorType: 'PHOTOGRAPHER', totals: { ...base.totals, proViews: 900 } };

    it('lists every service for a non-partner, partner ones marked, coming-soon ones last', () => {
        const list = rows(base);
        expect(keys(list)).toEqual(['inquiries', 'reach', 'feedCard', 'discount', 'printKit', 'eventPacks']);
        expect(list.find((row) => row.key === 'inquiries')).toEqual({ key: 'inquiries', value: { kind: 'partnersOnly' }, opens: 'sheet' });
        expect(list.find((row) => row.key === 'reach')).toEqual({ key: 'reach', value: null, opens: 'sheet' });
        expect(list.find((row) => row.key === 'printKit')).toMatchObject({ comingSoon: true, opens: null });
    });

    it('lets a locked perk open "Become a partner" only when the server offers it', () => {
        expect(rows(base).find((row) => row.key === 'discount')?.opens).toBeNull();
        const offered = { ...base, showPartnerPrompt: true };
        expect(rows(offered).find((row) => row.key === 'discount')?.opens).toBe('becomePartner');
        expect(rows(offered).find((row) => row.key === 'feedCard')?.opens).toBe('becomePartner');
    });

    it('adds print prices for photographers', () => {
        expect(keys(rows({ ...base, vendorType: 'PHOTOGRAPHER' }))).toContain('printPrices');
    });

    it('gives a partner live values', () => {
        const earnings = { state: 'ready' as const, balances: [{ currency: 'EUR', earnedMinor: 15000, paidMinor: 3000, owedMinor: 12000 }], tierProgress: null };
        const list = rows(partner, { hasNewInquiry: true, priceCount: 3, earnings });
        expect(list.find((row) => row.key === 'inquiries')?.value).toEqual({ kind: 'new' });
        expect(list.find((row) => row.key === 'printPrices')?.value).toEqual({ kind: 'count', count: 3 });
        expect(list.find((row) => row.key === 'reach')?.value).toEqual({ kind: 'views', count: 900 });
        expect(list.find((row) => row.key === 'discount')?.value).toEqual({ kind: 'owed', minor: 12000, currency: 'EUR' });
    });

    it('shows a partner no value where there is nothing to say yet', () => {
        const list = rows(partner, { earnings: { state: 'loading' } });
        expect(list.find((row) => row.key === 'inquiries')?.value).toBeNull();
        expect(list.find((row) => row.key === 'printPrices')?.value).toBeNull();
        expect(list.find((row) => row.key === 'discount')?.value).toBeNull();
    });

    it('leaves the feed card out for a partner without one', () => {
        expect(keys(rows(partner))).not.toContain('feedCard');
        const withCard = businessServiceRows(partner, {
            sections: businessSections(partner, { variant: 'FEATURE_CARD' } as never),
            hasNewInquiry: false,
            priceCount: 0,
            earnings: { state: 'hidden' },
        });
        expect(withCard.find((row) => row.key === 'feedCard')).toEqual({ key: 'feedCard', value: null, opens: 'sheet' });
    });
});

describe('groupServiceRows', () => {
    const rowsFor = (overview: BusinessOverviewDto) =>
        businessServiceRows(overview, { sections: businessSections(overview, null), hasNewInquiry: false, priceCount: 0, earnings: { state: 'hidden' } });
    const keys = (list: { key: string }[]) => list.map((row) => row.key);

    it('puts what a non-partner can use first, then the partner rows, then what is coming', () => {
        const groups = groupServiceRows(rowsFor({ ...base, vendorType: 'PHOTOGRAPHER' }));
        expect(keys(groups.available)).toEqual(['reach']);
        expect(keys(groups.locked)).toEqual(['inquiries', 'printPrices', 'feedCard', 'discount']);
        expect(keys(groups.comingSoon)).toEqual(['printKit', 'eventPacks']);
    });

    it('locks nothing for a partner', () => {
        const groups = groupServiceRows(rowsFor({ ...base, partner: true }));
        expect(groups.locked).toEqual([]);
        expect(keys(groups.available)).toEqual(['inquiries', 'reach', 'discount']);
    });
});

describe('businessEventTools', () => {
    it('lists the tools each type gets inside an event', () => {
        expect(businessEventTools('PHOTOGRAPHER')).toEqual(['proAlbum', 'sneakPeek', 'prints']);
        expect(businessEventTools('VIDEOGRAPHER')).toEqual(['proAlbum', 'sneakPeek']);
        expect(businessEventTools('PLANNER')).toEqual(['schedule', 'announce', 'rsvpReport', 'shareLinks']);
        expect(businessEventTools('MUSIC')).toEqual(['liveRequests']);
        expect(businessEventTools('OTHER')).toEqual([]);
        expect(businessEventTools(undefined)).toEqual([]);
    });
});

describe('eventDateTile', () => {
    it('splits the date into a day and a short month', () => {
        expect(eventDateTile('en', '2026-06-12T15:00:00Z')).toEqual({ day: '12', month: 'Jun' });
        expect(eventDateTile('el', '2026-06-12T15:00:00Z')?.day).toBe('12');
    });

    it('has nothing for an event without a date', () => {
        expect(eventDateTile('en', null)).toBeNull();
    });
});

describe('businessHasNumbers', () => {
    it('is false when every total and month is zero', () => {
        const zeros = { ...base, totals: { events: 0, guests: 0, listTaps: 0, proViews: 0 }, trend: [{ month: '2026-11', views: 0 }] };
        expect(businessHasNumbers(zeros)).toBe(false);
    });

    it('is true with any count or any month with views', () => {
        expect(businessHasNumbers(base)).toBe(true);
        expect(businessHasNumbers({ ...base, totals: { events: 0, guests: 0, listTaps: 0 }, trend: [{ month: '2026-11', views: 4 }] })).toBe(true);
    });
});

describe('businessEarnings', () => {
    const portal = {
        name: 'Villa',
        totals: [{ currency: 'EUR', accruedMinor: 300, paidMinor: 100 }],
        tierProgress: null,
    } as unknown as PartnerPortalResponseDto;

    it('is hidden for non-partners', () => {
        expect(businessEarnings(false, { data: portal, error: null, isLoading: false })).toEqual({ state: 'hidden' });
    });

    it('reads the balances', () => {
        expect(businessEarnings(true, { data: portal, error: null, isLoading: false })).toMatchObject({
            state: 'ready',
            balances: [{ currency: 'EUR', owedMinor: 200 }],
        });
    });

    it('names the refusals and any other failure', () => {
        const refused = (errorCode: number) => businessEarnings(true, { error: new ApiError(403, { errorCode }), isLoading: false });
        expect(refused(ERROR_CODES.PARTNER_EMAIL_NOT_VERIFIED)).toEqual({ state: 'notVerified' });
        expect(refused(ERROR_CODES.PARTNER_NOT_LINKED)).toEqual({ state: 'notLinked' });
        expect(businessEarnings(true, { error: new ApiError(500, null), isLoading: false })).toEqual({ state: 'failed' });
        expect(businessEarnings(true, { error: null, isLoading: true })).toEqual({ state: 'loading' });
    });
});

describe('trendListLabel', () => {
    it('lists every month with its views', () => {
        const trend = [
            { month: '2026-10', views: 0 },
            { month: '2026-11', views: 15 },
        ];
        expect(trendListLabel('en', trend, (month, views) => `${month}: ${views}`)).toBe('October 2026: 0, November 2026: 15');
    });
});

describe('monthLabel', () => {
    it('formats YYYY-MM as a short month', () => {
        expect(monthLabel('en', '2026-10')).toBe('Oct');
        expect(monthLabel('el', '2026-10')).toMatch(/^Οκτ/);
    });
});

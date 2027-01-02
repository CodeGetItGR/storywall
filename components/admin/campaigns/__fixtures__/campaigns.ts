import type {
    CampaignCountsDto,
    CampaignDetailDto,
    CampaignDto,
    CampaignLinkDto,
    CampaignLinkStatsDto,
    CampaignListDto,
    CampaignListItemDto,
} from '@/lib/api/types';

export function countsFixture(overrides: Partial<CampaignCountsDto> = {}): CampaignCountsDto {
    return {
        visits: 0,
        visitors: 0,
        createClicks: 0,
        plansClicks: 0,
        planPicks: 0,
        signedUp: 0,
        createdEvent: 0,
        paidHost: 0,
        sales: 0,
        salesRevenueMinorByCurrency: {},
        ...overrides,
    };
}

export function campaignFixture(overrides: Partial<CampaignDto> = {}): CampaignDto {
    return {
        id: 'launch',
        name: 'Launch 50%',
        linkName: 'launch50',
        status: 'LIVE',
        startsAt: '2026-06-01T07:00:00Z',
        endsAt: '2026-06-30T20:59:00Z',
        archivedAt: null,
        discount: {
            id: 'discount-1',
            percent: 50,
            label: 'Launch offer',
            startsAt: '2026-06-01T07:00:00Z',
            endsAt: '2026-06-30T20:59:00Z',
            stoppedAt: null,
            status: 'LIVE',
        },
        linkCount: 4,
        createdAt: '2026-05-25T09:00:00Z',
        ...overrides,
    };
}

// Visitors and sales on each of the 30 days up to Storybook's clock (17 May to 15 June), rising when `rising`.
export function dailyFixture(rising: boolean, scale = 10) {
    return Array.from({ length: 30 }, (_, index) => ({
        date: new Date(Date.UTC(2026, 4, 17 + index)).toISOString().slice(0, 10),
        visitors: scale === 0 ? 0 : Math.max(0, Math.round((rising ? index : 30 - index) * scale * 0.1 + (index % 3))),
        sales: scale === 0 ? 0 : Math.max(0, Math.round((rising ? index : 30 - index) * scale * 0.01 + (index % 4 === 0 ? 1 : 0))),
    }));
}

export function linkFixture(overrides: Partial<CampaignLinkDto> = {}): CampaignLinkDto {
    return {
        id: 'link-1',
        name: 'Instagram story · EL',
        destinationPath: '/el',
        utmSource: 'instagram',
        utmMedium: 'social',
        utmCampaign: 'launch50-story-el',
        createdAt: '2026-05-25T09:00:00Z',
        linkGroup: null,
        destinationAnchor: 'pricing',
        shortCode: 'instagram-organic-launch50-story-el',
        campaignId: 'launch',
        ...overrides,
    };
}

const ITEMS: CampaignListItemDto[] = [
    {
        campaign: campaignFixture(),
        current: countsFixture({
            visits: 1460,
            visitors: 1240,
            plansClicks: 410,
            createClicks: 220,
            planPicks: 130,
            signedUp: 64,
            createdEvent: 41,
            paidHost: 18,
            sales: 21,
            salesRevenueMinorByCurrency: { EUR: 104900 },
        }),
        previous: countsFixture({ visits: 1010, visitors: 890, signedUp: 40, sales: 9, salesRevenueMinorByCurrency: { EUR: 44100 } }),
        daily: dailyFixture(true, 6),
    },
    {
        campaign: campaignFixture({
            id: 'autumn',
            name: 'Autumn posts',
            linkName: 'autumn',
            startsAt: null,
            endsAt: null,
            discount: null,
            linkCount: 6,
        }),
        current: countsFixture({ visits: 610, visitors: 540, signedUp: 12, sales: 3, salesRevenueMinorByCurrency: { EUR: 14700 } }),
        previous: countsFixture({ visits: 700, visitors: 620, signedUp: 15, sales: 3, salesRevenueMinorByCurrency: { EUR: 14700 } }),
        daily: dailyFixture(false, 3),
    },
    {
        campaign: campaignFixture({
            id: 'wedding-fair',
            name: 'Wedding fair',
            linkName: 'wedding-fair',
            status: 'SCHEDULED',
            startsAt: '2026-07-04T07:00:00Z',
            endsAt: '2026-07-06T20:00:00Z',
            discount: null,
            linkCount: 2,
        }),
        current: countsFixture(),
        previous: countsFixture(),
        daily: dailyFixture(false, 0),
    },
    {
        campaign: campaignFixture({
            id: 'tiktok-test',
            name: 'TikTok test',
            linkName: 'tiktok-test',
            startsAt: null,
            endsAt: null,
            discount: null,
            linkCount: 1,
        }),
        current: countsFixture({ visits: 150, visitors: 132 }),
        previous: countsFixture({ visits: 20, visitors: 18 }),
        daily: dailyFixture(true, 1),
    },
    {
        campaign: campaignFixture({
            id: 'spring',
            name: 'Spring 20%',
            linkName: 'spring20',
            status: 'ENDED',
            startsAt: '2026-04-01T07:00:00Z',
            endsAt: '2026-04-30T20:59:00Z',
            discount: {
                id: 'discount-0',
                percent: 20,
                label: null,
                startsAt: '2026-04-01T07:00:00Z',
                endsAt: '2026-04-30T20:59:00Z',
                stoppedAt: null,
                status: 'ENDED',
            },
        }),
        current: countsFixture({ visits: 30, visitors: 26, signedUp: 1 }),
        previous: countsFixture({ visits: 400, visitors: 380, signedUp: 20, sales: 6, salesRevenueMinorByCurrency: { EUR: 23500 } }),
        daily: dailyFixture(false, 1),
    },
    {
        campaign: campaignFixture({
            id: 'old-bio',
            name: 'October bio link',
            linkName: 'october-bio',
            status: 'ARCHIVED',
            startsAt: null,
            endsAt: null,
            archivedAt: '2026-05-02T10:00:00Z',
            discount: null,
            linkCount: 1,
        }),
        current: countsFixture({ visits: 12, visitors: 11 }),
        previous: countsFixture({ visits: 15, visitors: 14 }),
        daily: dailyFixture(false, 0),
    },
];

export const campaignListFixture: CampaignListDto = {
    previousSince: '2026-04-16T21:00:00Z',
    previousUntil: '2026-05-16T21:00:00Z',
    current: countsFixture({ visits: 2262, visitors: 1949, signedUp: 77, sales: 24, salesRevenueMinorByCurrency: { EUR: 119600 } }),
    previous: countsFixture({ visits: 2145, visitors: 1922, signedUp: 75, sales: 18, salesRevenueMinorByCurrency: { EUR: 82300 } }),
    items: ITEMS,
};

// What the marketing role gets: the same, with no revenue anywhere.
export const campaignListForMarketingFixture: CampaignListDto = {
    ...campaignListFixture,
    current: { ...campaignListFixture.current, salesRevenueMinorByCurrency: null },
    previous: campaignListFixture.previous && { ...campaignListFixture.previous, salesRevenueMinorByCurrency: null },
    items: ITEMS.map((item) => ({
        ...item,
        current: { ...item.current, salesRevenueMinorByCurrency: null },
        previous: item.previous && { ...item.previous, salesRevenueMinorByCurrency: null },
    })),
};

export const emptyCampaignListFixture: CampaignListDto = { ...campaignListFixture, current: countsFixture(), previous: countsFixture(), items: [] };

function statsFixture(id: string, link: Partial<CampaignLinkDto>, counts: Partial<CampaignCountsDto> = {}): CampaignLinkStatsDto {
    return { link: linkFixture({ id, shortCode: id, ...link }), counts: countsFixture(counts) };
}

// "Launch 50%" with eight links that add up to its numbers: four on Instagram in two languages, one
// each on Facebook, Google and email, and a partner link with no visits yet.
export const campaignDetailFixture: CampaignDetailDto = {
    campaign: campaignFixture({ linkCount: 8 }),
    deletable: false,
    previousSince: campaignListFixture.previousSince,
    previousUntil: campaignListFixture.previousUntil,
    current: ITEMS[0].current,
    previous: ITEMS[0].previous,
    daily: ITEMS[0].daily,
    previousDaily: dailyFixture(false, 4),
    links: [
        statsFixture('ig-post-el', { name: 'Instagram post · EL', utmCampaign: 'launch50-post-el' }, { visitors: 400, signedUp: 22, sales: 8 }),
        statsFixture(
            'ig-post-en',
            { name: 'Instagram post · EN', utmCampaign: 'launch50-post-en', destinationPath: '/' },
            { visitors: 120, signedUp: 5, sales: 2 },
        ),
        statsFixture('ig-story-el', { name: 'Instagram story · EL', utmCampaign: 'launch50-story-el' }, { visitors: 300, signedUp: 14, sales: 5 }),
        statsFixture(
            'ig-story-ad-el',
            { name: 'Instagram story ad · EL', utmMedium: 'paid_social', utmCampaign: 'launch50-story-el' },
            { visitors: 150, signedUp: 9, sales: 3 },
        ),
        statsFixture(
            'fb-post-el',
            { name: 'Facebook post · EL', utmSource: 'facebook', utmCampaign: 'launch50-post-el' },
            { visitors: 150, signedUp: 6, sales: 1 },
        ),
        statsFixture(
            'google-el',
            { name: 'Google Ads · EL', utmSource: 'google', utmMedium: 'cpc', utmCampaign: 'launch50-search-el' },
            { visitors: 80, signedUp: 6, sales: 2 },
        ),
        statsFixture(
            'email-el',
            { name: 'Email · EL', utmSource: 'newsletter', utmMedium: 'email', utmCampaign: 'launch50-email-el' },
            { visitors: 40, signedUp: 2 },
        ),
        statsFixture('partner-el', { name: 'Partner · acme · EL', utmSource: 'acme', utmMedium: 'partner', utmCampaign: 'launch50-partner-el' }),
    ],
    devices: [
        { device: 'PHONE', visits: 1020 },
        { device: 'DESKTOP', visits: 380 },
        { device: 'TABLET', visits: 60 },
    ],
    languages: [
        { language: 'el', visits: 1180 },
        { language: 'en', visits: 280 },
    ],
    pages: [
        { page: '/el', visits: 1120 },
        { page: '/', visits: 300 },
        { page: null, visits: 40 },
    ],
};

// What the marketing role gets: no revenue anywhere.
export const campaignDetailForMarketingFixture: CampaignDetailDto = {
    ...campaignDetailFixture,
    current: { ...campaignDetailFixture.current, salesRevenueMinorByCurrency: null },
    previous: campaignDetailFixture.previous && { ...campaignDetailFixture.previous, salesRevenueMinorByCurrency: null },
    links: campaignDetailFixture.links.map((stats) => ({ ...stats, counts: { ...stats.counts, salesRevenueMinorByCurrency: null } })),
};

// All time: nothing to compare with.
export const campaignDetailAllTimeFixture: CampaignDetailDto = {
    ...campaignDetailFixture,
    previousSince: null,
    previousUntil: null,
    previous: null,
    previousDaily: [],
};

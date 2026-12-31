import { planRequirementsOf } from '@/lib/__fixtures__/planRequirements';
import type { EventTypeConvention, PlanTierResponseDto } from '@/lib/api/types';

// An event plan as the public config sends it, with only what a test cares about filled in.
export function eventPlan(code: string, moduleKeys: string[], overrides: Partial<PlanTierResponseDto> = {}): PlanTierResponseDto {
    return {
        id: `plan-${code}`,
        code,
        scope: 'EVENT',
        name: code,
        description: null,
        sortOrder: 0,
        isDefault: false,
        isAssignable: true,
        isPublic: true,
        isGiftable: true,
        storageBytes: 5_368_709_120,
        maxMembers: null,
        priceAmountMinor: null,
        priceCurrency: 'EUR',
        billingPeriod: 'ONE_TIME',
        discountPercent: null,
        discountLabel: null,
        discountStartsAt: null,
        discountEndsAt: null,
        moduleKeys,
        paidModules: [],
        moduleConfigs: null,
        eventTypeKey: 'WEDDING',
        sharedGroupKey: null,
        initialOptions: eventPlanOptions(code, [[12, 9900]]),
        extensionOptions: [],
        requirements: planRequirementsOf(moduleKeys),
        ...overrides,
    } as PlanTierResponseDto;
}

// Durations on sale: [months, price in cents].
export function eventPlanOptions(code: string, durations: [number, number][]): PlanTierResponseDto['initialOptions'] {
    return durations.map(([months, priceAmountMinor], sortOrder) => ({
        id: `${code}-${months}`,
        kind: 'INITIAL',
        months,
        priceAmountMinor,
        promoPriceAmountMinor: null,
        sortOrder,
        active: true,
    })) as PlanTierResponseDto['initialOptions'];
}

type Row = [EventTypeConvention, string, string, number, number, number, number, number, string];

// Production's plans on sale on 2026-12-29: type, code, name, sortOrder, guests, storage, months, price, modules.
const PRODUCTION_ROWS: Row[] = [
    [
        'BABY_SHOWER',
        'START_2',
        'START',
        6,
        50,
        10737418240,
        2,
        8900,
        'member_roles schedule stories playlist wishlist co_hosts theme posts gallery rsvp wishbook',
    ],
    ['BAPTISM', 'START', 'START', 0, 100, 16106127360, 12, 12900, 'schedule member_roles stories playlist theme posts gallery'],
    [
        'BAPTISM',
        'STORY',
        'STORY',
        1,
        250,
        26843545600,
        12,
        17900,
        'member_roles schedule stories playlist wishlist theme co_hosts posts rsvp gallery wishbook',
    ],
    [
        'BAPTISM',
        'BAPTISM_SIGNATURE',
        'SIGNATURE',
        2,
        500,
        53687091200,
        12,
        22900,
        'member_roles schedule stories playlist wishlist theme co_hosts posts rsvp gallery wishbook',
    ],
    [
        'BIRTHDAY',
        'BIRTHDAY',
        'Birthday',
        7,
        80,
        16106127360,
        3,
        9900,
        'member_roles schedule stories playlist wishlist co_hosts posts gallery rsvp wishbook',
    ],
    [
        'GENDER_REVEAL',
        'THE_REVEAL',
        'THE REVEAL',
        5,
        50,
        10737418240,
        2,
        8900,
        'member_roles schedule stories he_or_she co_hosts theme posts rsvp gallery wishbook',
    ],
    ['PRIVATE_PARTY', 'VIP_PARTY', 'Social', 8, 150, 16106127360, 3, 13900, 'schedule member_roles stories playlist wishlist co_hosts posts gallery'],
    [
        'PRIVATE_PARTY',
        'VIP_PARTY_2',
        'Exclusive',
        9,
        300,
        26843545600,
        3,
        16900,
        'member_roles schedule stories playlist wishlist co_hosts posts gallery rsvp wishbook',
    ],
    ['REUNION', 'GATHER', 'GATHER', 3, 150, 16106127360, 6, 17900, 'schedule member_roles stories playlist co_hosts posts rsvp gallery'],
    ['REUNION', 'LEGACY', 'LEGACY', 4, 500, 37580963840, 6, 19900, 'schedule member_roles stories playlist co_hosts posts rsvp gallery'],
    [
        'SOCIAL_EVENT',
        'SOCIAL_PARTIES',
        'Social Vibes',
        2,
        150,
        16106127360,
        3,
        14900,
        'schedule member_roles stories playlist co_hosts posts gallery rsvp',
    ],
    [
        'SOCIAL_EVENT',
        'SOCIAL_PARTIES_2',
        'Premium',
        8,
        500,
        37580963840,
        3,
        17900,
        'member_roles schedule stories playlist co_hosts posts gallery rsvp',
    ],
    [
        'SOCIAL_EVENT',
        'SOCIAL_PARTIES_3',
        'Signature',
        9,
        1500,
        53687091200,
        3,
        29900,
        'schedule member_roles stories playlist co_hosts posts rsvp gallery',
    ],
    ['WEDDING', 'BASIC', 'START', 0, 150, 16106127360, 12, 14900, 'schedule member_roles stories playlist posts gallery rsvp'],
    [
        'WEDDING',
        'PLUS',
        'STORY',
        1,
        500,
        26843545600,
        12,
        19900,
        'schedule member_roles stories playlist wishlist co_hosts posts rsvp gallery wishbook',
    ],
    [
        'WEDDING',
        'PRO',
        'SIGNATURE',
        2,
        1500,
        53687091200,
        12,
        36900,
        'schedule member_roles stories playlist wishlist co_hosts posts rsvp gallery wishbook',
    ],
];

export const PRODUCTION_PLANS: PlanTierResponseDto[] = PRODUCTION_ROWS.map(
    ([eventTypeKey, code, name, sortOrder, maxMembers, storageBytes, months, price, moduleKeys]) =>
        eventPlan(code, moduleKeys.split(' '), {
            eventTypeKey,
            name,
            sortOrder,
            maxMembers,
            storageBytes,
            initialOptions: eventPlanOptions(code, [[months, price]]),
        }),
);

const SMALL = {
    INVITATION: ['save_my_date', 'qr_cards'],
    QR: ['gallery', 'qr_cards'],
    WISHBOOK: ['wishbook', 'qr_cards'],
    QR_WISHBOOK: ['gallery', 'wishbook', 'qr_cards'],
};
const FEED = ['posts', 'gallery', 'wishbook', 'rsvp', 'stories', 'playlist', 'schedule', 'co_hosts', 'qr_cards'];
const PRICES = { INVITATION: 7500, QR: 5900, WISHBOOK: 4900, QR_WISHBOOK: 7900 };

function tablePlan(product: keyof typeof SMALL, sortOrder: number) {
    return eventPlan(`WEDDING_${product}`, SMALL[product], {
        product,
        name: product,
        sortOrder,
        initialOptions: eventPlanOptions(`WEDDING_${product}`, [[12, PRICES[product]]]),
    });
}

function tableSizes(product: 'FEED' | 'ALL', firstSortOrder: number, prices: number[]) {
    return [100, 200, 300].map((guests, index) =>
        eventPlan(`WEDDING_${product}_${guests}`, product === 'ALL' ? [...FEED, 'save_my_date'] : FEED, {
            product,
            name: `${product} ${guests}`,
            sortOrder: firstSortOrder + index,
            maxMembers: guests,
            storageBytes: (10 + index * 10) * 1_073_741_824,
            initialOptions: eventPlanOptions(`WEDDING_${product}_${guests}`, [[12, prices[index]]]),
        }),
    );
}

// What a price table makes for one event type: six products, Social Feed and all four in three sizes.
export const TABLE_PLANS: PlanTierResponseDto[] = [
    tablePlan('INVITATION', 0),
    ...tableSizes('FEED', 1, [8900, 11900, 14900]),
    tablePlan('QR', 4),
    tablePlan('WISHBOOK', 5),
    tablePlan('QR_WISHBOOK', 6),
    ...tableSizes('ALL', 7, [13900, 16900, 19900]),
];

const COMBINATIONS: [string, string[], number][] = [
    ['INVITATION_QR', ['save_my_date', 'gallery', 'qr_cards'], 11900],
    ['INVITATION_BOOK', ['save_my_date', 'wishbook', 'qr_cards'], 10900],
    ['INVITATION_QR_BOOK', ['save_my_date', 'gallery', 'wishbook', 'qr_cards'], 12900],
];

// The same table once the invitation is also sold together with QR photos and the guest book.
export const COMBINATION_PLANS: PlanTierResponseDto[] = [
    ...TABLE_PLANS,
    ...COMBINATIONS.map(([product, moduleKeys, price], index) =>
        eventPlan(`WEDDING_${product}`, moduleKeys, {
            product,
            name: product,
            sortOrder: 6.1 + index / 10,
            initialOptions: eventPlanOptions(`WEDDING_${product}`, [[12, price]]),
        }),
    ),
];

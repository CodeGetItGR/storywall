import { planRequirementsOf } from '@/lib/__fixtures__/planRequirements';
import type { AppConfigResponseDto, EventTypeConvention, PlanTierResponseDto } from '@/lib/api/types';
import type { SiteProduct } from '@/lib/site/products';

const GB = 1024 ** 3;

const MODULES: Record<SiteProduct, string[]> = {
    INVITATION: ['save_my_date', 'schedule', 'rsvp'],
    FEED: ['posts', 'gallery', 'wishbook'],
    QR: ['gallery'],
    WISHBOOK: ['wishbook'],
    QR_WISHBOOK: ['gallery', 'wishbook'],
    INVITATION_QR: ['save_my_date', 'schedule', 'rsvp', 'gallery'],
    INVITATION_BOOK: ['save_my_date', 'schedule', 'rsvp', 'wishbook'],
    INVITATION_QR_BOOK: ['save_my_date', 'schedule', 'rsvp', 'gallery', 'wishbook'],
    ALL: ['posts', 'gallery', 'wishbook', 'save_my_date', 'schedule', 'rsvp'],
};

type PlanInput = { amount: number; eventType: EventTypeConvention; guests?: number; product: SiteProduct; storageBytes?: number };

// A plan a price table made. The server says what it is sold as.
function plan({ amount, eventType, guests, product, storageBytes }: PlanInput): PlanTierResponseDto {
    const code = [eventType, product, guests].filter(Boolean).join('_');
    return {
        id: `plan-${code}`,
        code,
        product,
        scope: 'EVENT',
        name: code,
        description: null,
        sortOrder: 0,
        isDefault: false,
        isAssignable: true,
        isPublic: true,
        isGiftable: true,
        storageBytes: storageBytes ?? null,
        maxMembers: guests ?? null,
        priceAmountMinor: null,
        priceCurrency: 'EUR',
        billingPeriod: 'ONE_TIME',
        discountPercent: null,
        discountLabel: null,
        discountStartsAt: null,
        discountEndsAt: null,
        moduleKeys: MODULES[product],
        paidModules: [],
        moduleConfigs: null,
        eventTypeKey: eventType,
        sharedGroupKey: null,
        initialOptions: [
            { id: `option-${code}`, kind: 'INITIAL', months: 12, priceAmountMinor: amount, promoPriceAmountMinor: null, sortOrder: 0, active: true },
        ],
        extensionOptions: [],
        requirements: planRequirementsOf(MODULES[product]),
    };
}

// What the public pages read of /api/config: weddings on, one plan per product at the boards' prices.
export const SITE_CONFIG = {
    eventTypes: [{ eventTypeKey: 'WEDDING', isEnabled: true }],
    modules: MODULES.ALL.map((moduleKey) => ({ moduleKey, isEnabled: true })),
    planTiers: [
        plan({ eventType: 'WEDDING', product: 'INVITATION', amount: 7500 }),
        plan({ eventType: 'WEDDING', product: 'FEED', amount: 8900 }),
        plan({ eventType: 'WEDDING', product: 'QR', amount: 5900, storageBytes: 100 * GB }),
        plan({ eventType: 'WEDDING', product: 'WISHBOOK', amount: 4900 }),
        plan({ eventType: 'WEDDING', product: 'ALL', amount: 13900 }),
    ],
    media: { estimateAvgImageBytes: 4 * 1024 ** 2, estimateAvgVideoBytes: 90 * 1024 ** 2, estimateImageRatio: 0.7 },
    translations: { eventTypes: {} },
    company: { name: 'Δοκιμή ΙΚΕ', supportEmail: 'help@example.com', vatNumber: '123456789', gemiNumber: '987654321000' },
    newsletter: { enabled: false },
} as unknown as AppConfigResponseDto;

const birthday = (product: SiteProduct, amount: number, more: Partial<PlanInput> = {}) => plan({ eventType: 'BIRTHDAY', product, amount, ...more });
const stops = (product: SiteProduct, amounts: number[]) => amounts.map((amount, index) => birthday(product, amount, { guests: (index + 1) * 50 }));

// The same, with birthdays at the design's own prices, and an old hand-made plan that no page may count.
export const SITE_CONFIG_WITH_BIRTHDAYS: AppConfigResponseDto = {
    ...SITE_CONFIG,
    eventTypes: ['WEDDING', 'BIRTHDAY', 'GRADUATION'].map((eventTypeKey) => ({
        eventTypeKey,
        isEnabled: true,
    })) as AppConfigResponseDto['eventTypes'],
    planTiers: [
        ...SITE_CONFIG.planTiers,
        birthday('INVITATION', 2999),
        birthday('QR', 1499, { storageBytes: 15 * GB }),
        birthday('WISHBOOK', 1999),
        ...stops('FEED', [4499, 4999, 5499, 5999]),
        birthday('INVITATION_QR', 3999),
        birthday('INVITATION_BOOK', 4499),
        birthday('QR_WISHBOOK', 3099),
        birthday('INVITATION_QR_BOOK', 5499),
        ...stops('ALL', [6399, 6799, 7199, 7599]),
        { ...plan({ eventType: 'GRADUATION', product: 'ALL', amount: 4999 }), product: null },
    ],
};

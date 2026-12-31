import { planRequirementsOf } from '@/lib/__fixtures__/planRequirements';
import type { AppConfigResponseDto, PlanTierResponseDto } from '@/lib/api/types';

const PLANS: Record<string, { amount: number; modules: string[] }> = {
    INVITATION: { amount: 7500, modules: ['save_my_date', 'schedule', 'rsvp'] },
    FEED: { amount: 8900, modules: ['posts', 'gallery', 'wishbook'] },
    QR: { amount: 5900, modules: ['gallery'] },
    WISHBOOK: { amount: 4900, modules: ['wishbook'] },
    ALL: { amount: 13900, modules: ['posts', 'gallery', 'wishbook', 'save_my_date', 'schedule', 'rsvp'] },
};

function plan(code: string, priceAmountMinor: number, moduleKeys: string[]): PlanTierResponseDto {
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
        storageBytes: null,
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
        initialOptions: [
            { id: `option-${code}`, kind: 'INITIAL', months: 12, priceAmountMinor, promoPriceAmountMinor: null, sortOrder: 0, active: true },
        ],
        extensionOptions: [],
        requirements: planRequirementsOf(moduleKeys),
    };
}

// What the public pages read of /api/config: weddings on, one plan per product at the boards' prices.
export const SITE_CONFIG = {
    eventTypes: [{ eventTypeKey: 'WEDDING', isEnabled: true }],
    modules: ['save_my_date', 'schedule', 'rsvp', 'posts', 'gallery', 'wishbook'].map((moduleKey) => ({ moduleKey, isEnabled: true })),
    planTiers: Object.entries(PLANS).map(([code, { amount, modules }]) => plan(code, amount, modules)),
    company: { name: 'Δοκιμή ΙΚΕ', supportEmail: 'help@example.com', vatNumber: '123456789', gemiNumber: '987654321000' },
    newsletter: { enabled: false },
} as unknown as AppConfigResponseDto;

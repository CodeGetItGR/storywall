import type { EventTypeModuleChoicesDto, EventTypeModuleResponseDto } from '@/lib/api/types';

// A wedding's lists, as GET /api/admin/event-types/WEDDING/modules/choices answers.
export function moduleChoicesFixture(overrides: Partial<EventTypeModuleChoicesDto> = {}): EventTypeModuleChoicesDto {
    return {
        invitation: { always: ['save_my_date', 'schedule', 'rsvp', 'qr_cards'], on: ['wishlist'], off: ['he_or_she'] },
        socialFeed: {
            always: ['posts', 'gallery', 'wishbook', 'schedule', 'qr_cards'],
            on: ['rsvp', 'wishlist', 'stories', 'playlist', 'theme', 'member_roles', 'vendors', 'co_hosts'],
            off: ['he_or_she', 'quiz_polls'],
        },
        sections: {
            always: ['invitation', 'date', 'photo', 'blank'],
            on: [
                'coupleNames',
                'coupleProfiles',
                'weddingSponsors',
                'ourStoryProposal',
                'coupleContact',
                'countdown',
                'locations',
                'gallery',
                'dressCode',
                'accommodation',
                'contact',
            ],
            off: ['faq'],
        },
        ...overrides,
    };
}

const KEYS = ['posts', 'rsvp', 'playlist', 'vendors', 'wishlist', 'save_my_date'] as const;

export const VENDORS_CONFIG = {
    maxVendors: 5,
    accessDaysAfterEvent: 30,
    proStorageBytes: 5_368_709_120,
    allowedTypes: ['PHOTOGRAPHER'],
};

// The type's rows, as GET /api/admin/event-types/WEDDING/modules answers.
export function moduleRowsFixture(names: Partial<Record<string, EventTypeModuleResponseDto['name']>> = {}): EventTypeModuleResponseDto[] {
    return KEYS.map((moduleKey, index) => ({
        eventTypeKey: 'WEDDING',
        moduleKey,
        applicability: 'DEFAULT_ON',
        defaultConfig: moduleKey === 'vendors' ? VENDORS_CONFIG : {},
        sortOrder: index,
        includedInPlan: null,
        name: names[moduleKey] ?? null,
        description: null,
        cardLabel: null,
    }));
}

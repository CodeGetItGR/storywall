import { describe, expect, it } from 'vitest';

import type { EventAddonDto, EventModuleResponseDto, PaidServiceResponseDto, PlanTierResponseDto, PlatformModuleResponseDto } from '@/lib/api/types';
import {
    addonsStorageArea,
    broughtFeatureAddons,
    featureAddonMode,
    featureAddonOffers,
    featureAddonsTotalMinor,
    pickedFeatureAddons,
    saveMyDateAddon,
} from '@/lib/featureAddons';

function unlock(code: string, moduleKey: string, priceAmountMinor: number, overrides: Partial<PaidServiceResponseDto> = {}): PaidServiceResponseDto {
    return {
        id: `svc-${code}`,
        code,
        kind: 'MODULE_UNLOCK',
        name: code,
        description: null,
        sortOrder: 0,
        isAssignable: true,
        isPublic: true,
        priceAmountMinor,
        priceCurrency: 'EUR',
        billingPeriod: 'ONE_TIME',
        grantsStorageBytes: null,
        grantsModuleKey: moduleKey,
        planTierIds: [],
        ...overrides,
    };
}

const platformModules = ['posts', 'rsvp', 'gallery', 'save_my_date'].map(
    (moduleKey, sortOrder) =>
        ({ id: moduleKey, moduleKey, name: moduleKey, description: null, isEnabled: true, sortOrder }) as PlatformModuleResponseDto,
);
const plan = { id: 'plan-lite', code: 'LITE', moduleKeys: ['posts'] } as unknown as PlanTierResponseDto;
const saveMyDate = unlock('SMD', 'save_my_date', 2900);
const rsvp = unlock('RSVP', 'rsvp', 900);
const gallery = unlock('GALLERY', 'gallery', 1500);
const paidServices = [saveMyDate, rsvp, gallery];

function eventModule(moduleKey: string, isEnabled = true): EventModuleResponseDto {
    return {
        id: moduleKey,
        eventId: 'evt',
        moduleKey,
        isEnabled,
        configuration: null,
        createdAt: '',
        isAvailable: isEnabled,
    } as EventModuleResponseDto;
}

function owned(code: string): EventAddonDto {
    return { code, name: code, priceAmountMinor: 900, billingPeriod: 'ONE_TIME', activatedAt: '2026-11-17T10:00:00Z' };
}

const base = { paidServices, platformModules, plan, eventModules: [eventModule('posts')], ownedAddons: [] as EventAddonDto[] };

describe('featureAddonMode', () => {
    it('pays on its own when live, with the plan when a draft, and not at all otherwise', () => {
        expect(featureAddonMode('ACTIVE')).toBe('checkout');
        expect(featureAddonMode('DRAFT')).toBe('draft');
        expect(featureAddonMode(null)).toBeNull();
    });
});

describe('featureAddonOffers', () => {
    // It's still charged with the activation, so the host must be able to take it off.
    it('keeps a draft pick removable after its plan stops selling it', () => {
        const withoutFeed = { ...plan, moduleKeys: ['wishbook'] } as PlanTierResponseDto;
        const offers = featureAddonOffers({ ...base, plan: withoutFeed, ownedAddons: [owned('SMD')], mode: 'draft' });
        expect(offers.find((offer) => offer.service.code === 'SMD')).toMatchObject({ added: true, retired: true });
        expect(
            featureAddonOffers({ ...base, plan: withoutFeed, ownedAddons: [owned('SMD')], mode: 'checkout' }).map((offer) => offer.service.code),
        ).toEqual(['RSVP', 'GALLERY']);
    });

    it('keeps a draft pick removable after it leaves the catalogue', () => {
        const offers = featureAddonOffers({ ...base, paidServices: [], ownedAddons: [owned('OLD')], mode: 'draft' });
        expect(offers).toMatchObject([{ added: true, retired: true, service: { code: 'OLD', name: 'OLD', priceAmountMinor: 900 } }]);
    });

    it('does not list a draft pick its plan now includes', () => {
        const including = { ...plan, moduleKeys: ['posts', 'save_my_date'] } as PlanTierResponseDto;
        expect(
            featureAddonOffers({ ...base, plan: including, ownedAddons: [owned('SMD')], mode: 'draft' }).map((offer) => offer.service.code),
        ).toEqual(['RSVP', 'GALLERY']);
    });

    // The server refuses it: a plan's config has a row for each module its event type supports.
    it('leaves out a module the event type does not support', () => {
        const social = { ...plan, moduleConfigs: { posts: {}, rsvp: {}, gallery: {} } } as unknown as PlanTierResponseDto;
        expect(featureAddonOffers({ ...base, plan: social, mode: 'checkout' }).map((offer) => offer.service.code)).toEqual(['RSVP', 'GALLERY']);
    });

    it('offers every unlock the plan sells for a module it lacks', () => {
        expect(featureAddonOffers({ ...base, mode: 'checkout' }).map((offer) => offer.service.code)).toEqual(['RSVP', 'GALLERY', 'SMD']);
    });

    it('offers nothing when the event cannot change add-ons', () => {
        expect(featureAddonOffers({ ...base, mode: null })).toEqual([]);
    });

    it('leaves out an unlock sold only on other plans', () => {
        const offers = featureAddonOffers({
            ...base,
            paidServices: [unlock('RSVP', 'rsvp', 900, { planTierIds: ['plan-other'] })],
            mode: 'checkout',
        });
        expect(offers).toEqual([]);
    });

    it('leaves out a module the event already has, such as an admin grant', () => {
        const offers = featureAddonOffers({ ...base, eventModules: [eventModule('posts'), eventModule('rsvp')], mode: 'checkout' });
        expect(offers.map((offer) => offer.service.code)).toEqual(['GALLERY', 'SMD']);
    });

    it('counts a switched-off module as missing', () => {
        const offers = featureAddonOffers({ ...base, eventModules: [eventModule('rsvp', false)], mode: 'checkout' });
        expect(offers.map((offer) => offer.service.code)).toContain('RSVP');
    });

    it('hides an add-on a live event already bought', () => {
        const offers = featureAddonOffers({ ...base, eventModules: [eventModule('rsvp')], ownedAddons: [owned('RSVP')], mode: 'checkout' });
        expect(offers.map((offer) => offer.service.code)).toEqual(['GALLERY', 'SMD']);
    });

    it("keeps a draft's own add-on listed as added, so it can be removed", () => {
        const offers = featureAddonOffers({ ...base, eventModules: [eventModule('rsvp')], ownedAddons: [owned('RSVP')], mode: 'draft' });
        expect(offers).toEqual([
            { service: rsvp, added: true },
            { service: gallery, added: false },
            { service: saveMyDate, added: false },
        ]);
    });
});

describe('pickedFeatureAddons and featureAddonsTotalMinor', () => {
    it('keeps only ticked add-ons still on offer, in catalogue order, and sums their prices', () => {
        const offers = featureAddonOffers({ ...base, mode: 'checkout' });
        const picked = pickedFeatureAddons(offers, new Set(['SMD', 'GALLERY', 'GONE']));
        expect(picked.map((service) => service.code)).toEqual(['GALLERY', 'SMD']);
        expect(featureAddonsTotalMinor(picked)).toBe(saveMyDate.priceAmountMinor + gallery.priceAmountMinor);
    });

    // The server refuses a payment for both.
    it('leaves out an add-on another ticked one brings, and sells it on its own', () => {
        const offers = featureAddonOffers({ ...base, mode: 'checkout' });
        const both = new Set(['SMD', 'RSVP']);
        expect(pickedFeatureAddons(offers, both).map((service) => service.code)).toEqual(['SMD']);
        expect(pickedFeatureAddons(offers, new Set(['RSVP'])).map((service) => service.code)).toEqual(['RSVP']);

        expect([...broughtFeatureAddons(offers, both)]).toEqual(['RSVP']);
        expect([...broughtFeatureAddons(offers, new Set(['SMD']))]).toEqual(['RSVP']);
        expect(broughtFeatureAddons(offers, new Set(['RSVP'])).size).toBe(0);
    });

    it('never picks an add-on a draft already added', () => {
        const offers = featureAddonOffers({ ...base, eventModules: [eventModule('rsvp')], ownedAddons: [owned('RSVP')], mode: 'draft' });
        expect(pickedFeatureAddons(offers, new Set(['RSVP']))).toEqual([]);
    });
});

describe('what the event already has', () => {
    // V215 left every older event a switched-on row for the invitation, bought or not.
    it('offers a module whose row is on but which the event never paid for, live or draft', () => {
        const eventModules = [{ ...eventModule('save_my_date'), isAvailable: false, isIncluded: false }];
        for (const mode of ['checkout', 'draft'] as const) {
            expect(featureAddonOffers({ ...base, eventModules, mode }).map((offer) => offer.service.code)).toContain('SMD');
        }
    });

    it('never offers a module the event paid for, even while it is switched off', () => {
        const eventModules = [{ ...eventModule('save_my_date', false), isIncluded: true }];
        expect(featureAddonOffers({ ...base, eventModules, mode: 'checkout' }).map((offer) => offer.service.code)).not.toContain('SMD');
    });
});

describe('saveMyDateAddon', () => {
    it('is not sold on a plan without the feed, where the invitation could not open', () => {
        const wishbook = { ...plan, moduleKeys: ['wishbook'] };
        expect(saveMyDateAddon(paidServices, platformModules, wishbook)).toBeNull();
        expect(featureAddonOffers({ ...base, plan: wishbook, eventModules: [], mode: 'draft' }).map((offer) => offer.service.code)).not.toContain(
            'SMD',
        );
    });

    it('finds the Save my date add-on sold on the plan', () => {
        expect(saveMyDateAddon(paidServices, platformModules, plan)).toBe(saveMyDate);
    });

    it('is null when the plan includes the invitation, sells no add-on, or is unknown', () => {
        expect(saveMyDateAddon(paidServices, platformModules, { ...plan, moduleKeys: ['posts', 'save_my_date'] })).toBeNull();
        expect(saveMyDateAddon([rsvp], platformModules, plan)).toBeNull();
        expect(saveMyDateAddon(paidServices, platformModules, null)).toBeNull();
    });
});

describe('addonsStorageArea', () => {
    const live = { eventStatus: 'ACTIVE' as const, storagePackCount: 0, featuresOffered: false, featuresSettled: true };

    it('sells storage packs on a live event whose plan has them', () => {
        expect(addonsStorageArea({ ...live, storagePackCount: 2, featuresOffered: true })).toBe('purchase');
    });

    it('hides the empty storage area when features are on offer', () => {
        expect(addonsStorageArea({ ...live, featuresOffered: true })).toBeNull();
    });

    it('says nothing is available only when the plan sells neither storage nor features', () => {
        expect(addonsStorageArea(live)).toBe('empty');
    });

    it('waits for the features before saying nothing is available', () => {
        expect(addonsStorageArea({ ...live, featuresSettled: false })).toBeNull();
    });

    it('keeps the storage note on an event that is not live yet', () => {
        expect(addonsStorageArea({ ...live, eventStatus: 'DRAFT', featuresOffered: true })).toBe('inactive');
    });
});

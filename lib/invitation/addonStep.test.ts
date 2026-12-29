import { describe, expect, it } from 'vitest';

import type {
    EventAddonDto,
    EventBillingResponseDto,
    EventMemberResponseDto,
    EventModuleResponseDto,
    EventStatus,
    PaidServiceResponseDto,
    PlanTierResponseDto,
    PlatformModuleResponseDto,
    PriceBreakdown,
    WithdrawalResponseDto,
} from '@/lib/api/types';
import {
    draftAddonChanges,
    draftAddonStepTotalMinor,
    draftQuoteOtherItems,
    invitationAddonStep,
    invitationPlanTotal,
    isPrimaryHostOf,
    opensInvitationAddonStep,
    retryAddonChanges,
} from '@/lib/invitation/addonStep';
import { sampleInvitationPlan } from '@/lib/invitation/samplePlan';

function unlock(code: string, moduleKey: string, priceAmountMinor: number): PaidServiceResponseDto {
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
    };
}

const saveMyDate = unlock('SMD', 'save_my_date', 2900);
const rsvp = unlock('RSVP', 'rsvp', 900);
const platformModules = ['posts', 'rsvp', 'save_my_date'].map(
    (moduleKey, sortOrder) =>
        ({ id: moduleKey, moduleKey, name: moduleKey, description: null, isEnabled: true, sortOrder }) as PlatformModuleResponseDto,
);
const lite = { id: 'plan-lite', code: 'LITE', scope: 'EVENT', sortOrder: 0, moduleKeys: ['posts'] } as unknown as PlanTierResponseDto;
const full = { id: 'plan-full', code: 'FULL', scope: 'EVENT', sortOrder: 1, moduleKeys: ['posts', 'save_my_date'] } as unknown as PlanTierResponseDto;

function moduleRow(moduleKey: string): EventModuleResponseDto {
    return { id: moduleKey, moduleKey, isEnabled: true } as EventModuleResponseDto;
}

function addon(code: string): EventAddonDto {
    return { code, name: code, priceAmountMinor: 900, billingPeriod: 'ONE_TIME', activatedAt: '' };
}

function sources(eventStatus: EventStatus = 'ACTIVE', planTierCode = 'LITE', addons: EventAddonDto[] = []) {
    return {
        paidServices: [saveMyDate, rsvp],
        platformModules,
        planTiers: [lite, full],
        billing: { eventStatus, planTierCode, addons, orders: [] } as Pick<
            EventBillingResponseDto,
            'eventStatus' | 'planTierCode' | 'addons' | 'orders'
        >,
        eventModules: [moduleRow('posts')],
    };
}

describe('invitationAddonStep', () => {
    // The Add-ons page lists it so it can be taken off; Publish neither sells nor keeps it.
    it('does not open for a draft pick its plan no longer sells', () => {
        const withoutFeed = { ...lite, moduleKeys: ['wishbook'] } as PlanTierResponseDto;
        expect(invitationAddonStep({ ...sources('DRAFT', 'LITE', [addon('SMD')]), planTiers: [withoutFeed] })).toBeNull();
    });

    it('offers the invitation alone: RSVP comes with it', () => {
        expect(invitationAddonStep(sources())).toEqual({
            mode: 'checkout',
            saveMyDate: { service: saveMyDate, added: false },
            draftRsvp: null,
        });
    });

    it('is null when the plan includes the invitation or no add-on is sold', () => {
        expect(invitationAddonStep(sources('ACTIVE', 'FULL'))).toBeNull();
        expect(invitationAddonStep({ ...sources(), paidServices: [rsvp] })).toBeNull();
    });

    it('reads the plan from billing once the plan left the public list', () => {
        const hidden = { ...sources(), planTiers: [] };
        expect(invitationAddonStep(hidden)).toBeNull();
        expect(invitationAddonStep({ ...hidden, billing: { ...hidden.billing, plan: lite } })?.saveMyDate.service).toBe(saveMyDate);
    });

    it("knows a draft's earlier RSVP, even one no longer on sale", () => {
        const draft = sources('DRAFT', 'LITE', [addon('RSVP')]);
        expect(invitationAddonStep(draft)).toMatchObject({ mode: 'draft', draftRsvp: rsvp });
        const retired = { ...rsvp, isPublic: false };
        expect(invitationAddonStep({ ...draft, paidServices: [saveMyDate, retired] })?.draftRsvp).toEqual(retired);
    });
});

describe('opensInvitationAddonStep', () => {
    const held = [{ status: 'HELD', scope: 'EVENT' }] as WithdrawalResponseDto[];

    it('opens when an add-on is sold and buying is not paused', () => {
        expect(opensInvitationAddonStep({ ...sources(), withdrawals: [] })).toBe(true);
    });

    it('stays shut while a whole-event withdrawal is under review', () => {
        expect(opensInvitationAddonStep({ ...sources(), withdrawals: held })).toBe(false);
    });

    it('stays shut when nothing is sold for the plan', () => {
        expect(opensInvitationAddonStep({ ...sources('ACTIVE', 'FULL'), withdrawals: [] })).toBe(false);
    });
});

describe('what the step changes on a draft', () => {
    const draft = invitationAddonStep(sources('DRAFT', 'LITE', [addon('RSVP')]))!;

    it('adds the invitation and takes off an earlier RSVP, which comes with it', () => {
        expect(draftAddonChanges(draft)).toEqual({ add: ['SMD'], remove: ['RSVP'] });
        const added = invitationAddonStep(sources('DRAFT', 'LITE', [addon('SMD')]))!;
        expect(draftAddonChanges(added)).toEqual({ add: [], remove: [] });
    });

    it("prices a draft's total from its activation quote and the pending changes", () => {
        // The quote already holds the RSVP opt-in: the invitation is added, RSVP taken off.
        expect(draftAddonStepTotalMinor(draft, 10_000)).toBe(12_000);
        expect(draftAddonStepTotalMinor(draft, null)).toBeNull();
    });

    it("lists a draft's plan and other add-ons apart from the step's own", () => {
        const quote = {
            totalMinor: 13_400,
            items: [
                { code: 'ACTIVATION', paidServiceCode: null },
                { code: 'ADDON', paidServiceCode: 'GUESTBOOK' },
                { code: 'ADDON', paidServiceCode: 'RSVP' },
            ],
        } as unknown as PriceBreakdown;
        expect(draftQuoteOtherItems(quote, draft).items.map((item) => item.paidServiceCode)).toEqual([null, 'GUESTBOOK']);
        expect(draftQuoteOtherItems(quote, draft).totalMinor).toBe(13_400);
    });
});

describe('isPrimaryHostOf', () => {
    const memberships = [{ id: 'mem-1', eventId: 'evt-1', deletedAt: null }] as EventMemberResponseDto[];
    const host = (memberId: string, displayOrder: number) => ({ id: memberId, eventId: 'evt-1', memberId, displayOrder, createdAt: '' });

    it("is true only for the event's main host", () => {
        expect(isPrimaryHostOf('evt-1', memberships, { hosts: [host('mem-1', 0)] })).toBe(true);
        expect(isPrimaryHostOf('evt-1', memberships, { hosts: [host('mem-0', 0), host('mem-1', 1)] })).toBe(false);
        expect(isPrimaryHostOf('evt-2', memberships, { hosts: [host('mem-1', 0)] })).toBe(false);
    });
});

describe('retryAddonChanges', () => {
    it('adds only what is new and removes what was dropped', () => {
        expect(retryAddonChanges(['SMD', 'RSVP'], [])).toEqual({ add: ['SMD', 'RSVP'], remove: [] });
        expect(retryAddonChanges(['SMD'], ['SMD', 'RSVP'])).toEqual({ add: [], remove: ['RSVP'] });
        expect(retryAddonChanges(['SMD', 'RSVP'], ['SMD'])).toEqual({ add: ['RSVP'], remove: [] });
    });
});

describe('invitationPlanTotal', () => {
    const plan = sampleInvitationPlan({ moduleKeys: ['posts'] });
    const option = plan.initialOptions[0];

    it('adds the invitation to the length the host chose', () => {
        expect(invitationPlanTotal(plan, option, saveMyDate)).toEqual({ amountMinor: 4900 + 2900, currency: 'EUR' });
        expect(invitationPlanTotal(plan, option, null)).toEqual({ amountMinor: 4900, currency: 'EUR' });
    });

    it('shows none without a length, or with an add-on in another currency', () => {
        expect(invitationPlanTotal(plan, null, saveMyDate)).toBeNull();
        expect(invitationPlanTotal(plan, option, { ...saveMyDate, priceCurrency: 'USD' })).toBeNull();
    });
});

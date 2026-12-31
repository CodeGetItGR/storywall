import { describe, expect, it } from 'vitest';

import { eventPlan, eventPlanOptions, TABLE_PLANS } from '@/lib/__fixtures__/eventPlans';
import type { EventDetailResponseDto, PlanTierResponseDto } from '@/lib/api/types';
import {
    eventChanges,
    missingFromPlan,
    movedReception,
    openingDetails,
    savingAgainstSingles,
    trialDurations,
    trialPlan,
    typedDetailsOf,
    usedModules,
    withReceptionTitle,
    withTypedDetails,
} from '@/lib/createEventTrial';
import { toDatetimeLocalValue } from '@/lib/datetime';
import type { InvitationDocument } from '@/lib/invitation/document';
import { EMPTY_TRIAL_DETAILS } from '@/lib/invitationTrial/details';
import { trialPlans } from '@/lib/invitationTrial/plans';
import type { TrialDetails } from '@/lib/invitationTrial/types';

const BASE = ['save_my_date', 'schedule', 'rsvp'];
const priced = (code: string, extras: string[], durations: [number, number][], overrides: Partial<PlanTierResponseDto> = {}) =>
    eventPlan(code, [...BASE, ...extras], { initialOptions: eventPlanOptions(code, durations), ...overrides });

const INV = priced(
    'INV',
    [],
    [
        [6, 5000],
        [12, 7500],
    ],
);
const INV_QR = priced('INV_QR', ['gallery'], [[12, 9900]]);
const INV_BOOK = priced('INV_BOOK', ['wishbook'], [[12, 9500]]);
const INV_QR_BOOK = priced('INV_QR_BOOK', ['gallery', 'wishbook'], [[12, 11900]]);
const ALL = priced('ALL', ['gallery', 'wishbook', 'posts', 'he_or_she'], [[12, 13900]]);
const ON_SALE = [ALL, INV_QR_BOOK, INV_BOOK, INV_QR, INV];

describe('trialPlans', () => {
    it('keeps only the plans with the invitation, its schedule and its RSVP', () => {
        expect(trialPlans([...TABLE_PLANS, INV]).map(({ code }) => code)).toEqual(['WEDDING_ALL_100', 'WEDDING_ALL_200', 'WEDDING_ALL_300', 'INV']);
    });

    it('leaves out a plan with no room for the reception, on a type that has one', () => {
        const room = (maxSections: number, eventTypeKey: 'WEDDING' | 'BIRTHDAY') =>
            priced(`${eventTypeKey}_${maxSections}`, [], [[12, 100]], { moduleConfigs: { schedule: { maxSections } }, eventTypeKey });
        expect(trialPlans([room(1, 'WEDDING'), room(2, 'WEDDING'), room(1, 'BIRTHDAY')]).map(({ code }) => code)).toEqual([
            'WEDDING_2',
            'BIRTHDAY_1',
        ]);
    });
});

describe('trialPlan', () => {
    it.each([
        [[], 'INV'],
        [['gallery'], 'INV_QR'],
        [['wishbook'], 'INV_BOOK'],
        [['gallery', 'wishbook'], 'INV_QR_BOOK'],
        [['he_or_she'], 'ALL'],
        // Nothing on sale has it: the cheapest of all.
        [['wishlist'], 'INV'],
    ])('with %j opens on %s', (used, code) => {
        expect(trialPlan(ON_SALE, used)?.code).toBe(code);
    });

    it('compares the 12-month prices, with a running sale taken off', () => {
        // Cheaper for 3 months, dearer for 12.
        const short = priced(
            'SHORT',
            [],
            [
                [3, 1000],
                [12, 9000],
            ],
        );
        const sale = priced('SALE', [], [[12, 9000]]);
        sale.initialOptions[0].promoPriceAmountMinor = 7000;
        expect(trialPlan([short, INV], [])?.code).toBe('INV');
        expect(trialPlan([short, INV, sale], [])?.code).toBe('SALE');
    });

    it('takes a plan without 12 months only when there is no other', () => {
        const short = priced('SHORT', [], [[3, 1000]]);
        expect(trialPlan([short, INV], [])?.code).toBe('INV');
        expect(trialPlan([short], [])?.code).toBe('SHORT');
        expect(trialPlan([], [])).toBeUndefined();
    });
});

it('starts every plan on its 12 months, or on the length picked while it is still sold', () => {
    const plans = [INV, INV_QR, priced('SHORT', [], [[3, 1000]])];
    expect(trialDurations(plans)).toEqual({ INV: 'INV-12', INV_QR: 'INV_QR-12' });
    expect(trialDurations(plans, { INV: 'INV-6', INV_QR: 'gone' })).toEqual({ INV: 'INV-6', INV_QR: 'INV_QR-12' });
});

describe('usedModules', () => {
    const section = (type: string, data: object = {}, visible = true) => ({ id: type, type, name: type, visible, data });
    const document = (...sections: object[]) => ({ sections }) as unknown as InvitationDocument;

    it('names the tools of the blocks on show, once each', () => {
        const used = usedModules(
            document(
                section('cover'),
                section('feedModule', { module: 'gallery' }),
                section('feedModule', { module: 'gallery' }),
                section('feedModule', { module: 'wishbook' }, false),
                section('feedRsvp'),
            ),
        );
        expect(used).toEqual(['gallery', 'rsvp']);
    });

    it('counts the gift, whose account needs its tool', () => {
        expect(usedModules(document(section('gift')))).toEqual(['wishlist']);
    });

    it('says what a cheaper plan lacks', () => {
        expect(missingFromPlan(INV_QR, ['gallery', 'wishbook', 'rsvp'])).toEqual(['wishbook']);
        expect(missingFromPlan(ALL, ['gallery', 'wishbook'])).toEqual([]);
    });
});

describe('savingAgainstSingles', () => {
    const single = (product: 'INVITATION' | 'FEED' | 'ALL', price: number, maxMembers: number | null = null) =>
        eventPlan(`${product}-${maxMembers}`, [], {
            product,
            maxMembers,
            initialOptions: eventPlanOptions(`${product}-${maxMembers}`, [[12, price]]),
        });
    const invitation = single('INVITATION', 7500);
    const feed = [single('FEED', 8900, 100), single('FEED', 11900, 200)];

    it('is the invitation and Social Feed of the same size bought apart, less all four', () => {
        const all = single('ALL', 16900, 200);
        expect(savingAgainstSingles([invitation, ...feed, all], all, all.initialOptions[0])).toEqual({ amountMinor: 2500, currency: 'EUR' });
    });

    it('says nothing without a saving, a single price or for another product', () => {
        const dear = single('ALL', 19400, 200);
        expect(savingAgainstSingles([invitation, ...feed, dear], dear, dear.initialOptions[0])).toBeNull();
        const all = single('ALL', 16900, 200);
        expect(savingAgainstSingles([invitation, all], all, all.initialOptions[0])).toBeNull();
        expect(savingAgainstSingles([invitation, ...feed], invitation, invitation.initialOptions[0])).toBeNull();
    });
});

// Times as the date field has them, in this computer's own time zone.
const iso = (local: string) => new Date(local).toISOString();
const DETAILS: TrialDetails = {
    ...EMPTY_TRIAL_DETAILS,
    title: 'Anna & Nikos',
    startAt: iso('2027-06-12T18:00'),
    endAt: iso('2027-06-13T02:00'),
    timezone: 'Europe/Athens',
    locationName: 'Church',
    locationAddress: 'Athens',
    mapsUrl: 'https://maps.example/church',
    rsvpDeadline: iso('2027-06-01T23:59'),
    reception: { title: 'Reception', startAt: iso('2027-06-12T21:00'), locationName: 'Hall', locationAddress: 'Athens', mapsUrl: null },
};

describe('withTypedDetails', () => {
    const typed = typedDetailsOf(DETAILS);

    it('changes nothing when nothing was typed', () => {
        expect(withTypedDetails(DETAILS, typed)).toEqual(DETAILS);
    });

    it('moves the end and the reception with the date, on the same clock', () => {
        // Into winter: the clocks change on the way.
        const moved = withTypedDetails(DETAILS, { ...typed, startAt: '2027-12-04T18:00' });
        expect(moved.startAt).toBe(iso('2027-12-04T18:00'));
        expect(toDatetimeLocalValue(moved.reception!.startAt)).toBe('2027-12-04T21:00');
        expect(moved.endAt).toBe(iso('2027-12-05T02:00'));
        expect(moved.rsvpDeadline).toBe(DETAILS.rsvpDeadline);
    });

    it('clears a reply deadline that is no longer before the event', () => {
        expect(withTypedDetails(DETAILS, { ...typed, startAt: '2027-05-20T18:00' }).rsvpDeadline).toBeNull();
    });

    it('keeps an empty field empty and trims the rest', () => {
        const next = withTypedDetails(EMPTY_TRIAL_DETAILS, { ...typed, title: ' Anna ', locationAddress: ' ', mapsUrl: '' });
        expect(next).toMatchObject({ title: 'Anna', locationAddress: null, mapsUrl: null });
    });

    it('takes the old place off the map when another is typed', () => {
        const next = withTypedDetails(DETAILS, { ...typed, locationName: 'Chapel' });
        expect(next.mapsUrl).not.toBe(DETAILS.mapsUrl);
        expect(next.mapsUrl).toContain('Chapel');
        expect(withTypedDetails(DETAILS, { ...typed, locationName: 'Chapel', mapsUrl: 'https://maps.example/chapel' }).mapsUrl).toBe(
            'https://maps.example/chapel',
        );
    });
});

describe('openingDetails', () => {
    const base = typedDetailsOf({ ...DETAILS, title: null });
    const kept = { ...typedDetailsOf(DETAILS), title: 'Typed', locationName: 'Typed place' };

    it("shows the invitation's own, and what was typed only where it has none", () => {
        expect(openingDetails(base, kept, false)).toEqual({ ...base, title: 'Typed' });
        expect(openingDetails(base, null, false)).toEqual(base);
    });

    it('shows what was typed after a reload of the details step', () => {
        expect(openingDetails(base, kept, true)).toMatchObject({ title: 'Typed', locationName: 'Typed place' });
    });
});

it('names a reception that has no name, which the server refuses', () => {
    expect(withReceptionTitle({ ...DETAILS, reception: { ...DETAILS.reception!, title: ' ' } }, 'Reception').reception?.title).toBe('Reception');
    expect(withReceptionTitle(DETAILS, 'Other')).toBe(DETAILS);
    expect(withReceptionTitle(EMPTY_TRIAL_DETAILS, 'Reception').reception).toBeNull();
});

describe('eventChanges', () => {
    const event = {
        title: DETAILS.title,
        eventType: 'WEDDING',
        schedule: { startAt: DETAILS.startAt, endAt: DETAILS.endAt, timezone: DETAILS.timezone, rsvpDeadline: DETAILS.rsvpDeadline },
        location: { name: 'Church', address: 'Athens', mapsUrl: DETAILS.mapsUrl },
        sessions: [{ id: 's2', isMain: false, isSecondary: true, deletedAt: null, startAt: DETAILS.reception!.startAt, endAt: null }],
    } as unknown as EventDetailResponseDto;
    const typed = typedDetailsOf(DETAILS);

    it('is empty when the event is what the review says', () => {
        expect(eventChanges(event, 'INV-12', typed, 'INV-12')).toEqual({});
        expect(movedReception(event, typed)).toBeNull();
    });

    it('names each difference', () => {
        expect(eventChanges(event, 'INV-12', { ...typed, title: 'Eva', timezone: 'Europe/London', locationName: 'Chapel' }, 'INV-6')).toMatchObject({
            title: 'Eva',
            timezone: 'Europe/London',
            locationName: 'Chapel',
            locationAddress: 'Athens',
            coverageOptionId: 'INV-6',
        });
    });

    it('keeps the end after the start and the replies before it, and takes the reception along', () => {
        const earlier = { ...typed, startAt: '2027-05-20T18:00' };
        expect(eventChanges(event, 'INV-12', earlier, 'INV-12')).toEqual({
            startAt: iso('2027-05-20T18:00'),
            endAt: iso('2027-05-21T02:00'),
            rsvpDeadline: iso('2027-05-20T17:59'),
        });
        expect(movedReception(event, earlier)).toEqual({ id: 's2', patch: { startAt: iso('2027-05-20T21:00') } });
    });

    it('goes on from a reception that was still to be moved', () => {
        const waiting = { id: 's2', patch: { startAt: iso('2027-06-20T21:00') } };
        // The event has its new date already; only the reception's save failed.
        const moved = { ...event, schedule: { ...event.schedule, startAt: iso('2027-06-20T18:00') } };
        expect(movedReception(moved, { ...typed, startAt: '2027-06-20T18:00' }, waiting)).toEqual(waiting);
        expect(movedReception(moved, { ...typed, startAt: '2027-06-21T18:00' }, waiting)?.patch.startAt).toBe(iso('2027-06-21T21:00'));
    });
});

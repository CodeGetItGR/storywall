import { describe, expect, it } from 'vitest';

import { applyEventPatch, applyReception, EMPTY_TRIAL_DETAILS } from '@/lib/invitationTrial/details';
import type { TrialDetails } from '@/lib/invitationTrial/types';

const details: TrialDetails = {
    ...EMPTY_TRIAL_DETAILS,
    title: 'Άννα & Νίκος',
    startAt: '2027-07-03T15:00:00Z',
    timezone: 'Europe/Athens',
    locationName: 'Church',
    locationAddress: 'Street 1',
    mapsUrl: 'https://maps.app.goo.gl/church',
    coverImageId: 'cover-1',
    reception: { title: 'Δεξίωση', startAt: '2027-07-03T18:00:00Z', locationName: 'Villa', locationAddress: 'Road 2', mapsUrl: null },
    setupMark: 'closed',
};

describe('applyEventPatch', () => {
    it('writes only what the patch names, and leaves the details it was given alone', () => {
        const before = structuredClone(details);
        expect(applyEventPatch(details, { title: 'Άννα', startAt: undefined })).toEqual({ ...details, title: 'Άννα' });
        expect(details).toEqual(before);
    });

    it('takes every field the trial has', () => {
        const patch = {
            title: 'T',
            description: 'D',
            startAt: '2027-08-01T15:00:00Z',
            endAt: '2027-08-02T15:00:00Z',
            timezone: 'Europe/Paris',
            locationName: 'L',
            locationAddress: 'A',
            mapsUrl: 'https://maps.example/x',
            rsvpDeadline: '2027-07-20T20:59:00Z',
        };
        expect(applyEventPatch(EMPTY_TRIAL_DETAILS, { ...patch, coverMediaId: 'cover-2' })).toEqual({ ...EMPTY_TRIAL_DETAILS, ...patch, coverImageId: 'cover-2' });
    });

    it('keeps an emptied field as nothing', () => {
        expect(applyEventPatch(details, { locationName: '', locationAddress: '', mapsUrl: '' })).toMatchObject({ locationName: null, locationAddress: null, mapsUrl: null });
    });

    it('drops what a trial does not have', () => {
        expect(applyEventPatch(details, { subtitle: 'x', visibility: 'PUBLIC', uploadFrame: 'NONE', brandingSettings: { a: 1 }, coverageOptionId: 'o' })).toEqual(details);
    });
});

describe('applyReception', () => {
    it('adds one with only what was typed', () => {
        const next = applyReception({ ...details, reception: null }, { eventId: 'invitation-trial', title: 'Δεξίωση', displayOrder: 1, isSecondary: true, startAt: '2027-07-03T18:00:00Z' });
        expect(next.reception).toEqual({ title: 'Δεξίωση', startAt: '2027-07-03T18:00:00Z', locationName: null, locationAddress: null, mapsUrl: null });
    });

    it('starts a new one empty, even over an old one', () => {
        const next = applyReception(details, { eventId: 'invitation-trial', title: 'Πάρτι', displayOrder: 1 });
        expect(next.reception).toEqual({ title: 'Πάρτι', startAt: null, locationName: null, locationAddress: null, mapsUrl: null });
    });

    it('changes only what the patch names', () => {
        expect(applyReception(details, { locationName: 'Hall', locationAddress: '', startAt: null, rsvpEnabled: true, displayOrder: 3 })).toEqual({
            ...details,
            reception: { title: 'Δεξίωση', startAt: null, locationName: 'Hall', locationAddress: null, mapsUrl: null },
        });
    });

    it('takes it away', () => {
        expect(applyReception(details, null)).toEqual({ ...details, reception: null });
    });
});

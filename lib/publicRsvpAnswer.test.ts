import { afterEach, describe, expect, it, vi } from 'vitest';

import { savePublicRsvpAnswer, storedPublicRsvpAnswer } from '@/lib/publicRsvpAnswer';

const reply = {
    guestName: 'Maria',
    attendanceStatus: 'ATTENDING' as const,
    phone: '6900000000',
    email: 'maria@example.com',
    adultCount: 2,
    childCount: 1,
    notes: 'Vegan',
    website: '',
    sessionAnswers: [{ sessionId: 'a', attending: true }],
};

afterEach(() => {
    vi.restoreAllMocks();
    window.localStorage.clear();
});

describe('the answer kept in this browser', () => {
    it('reads back what the guest answered, per event', () => {
        savePublicRsvpAnswer('e1', reply);
        expect(storedPublicRsvpAnswer('e1')).toEqual({
            attending: true,
            adultCount: 2,
            childCount: 1,
            sessionAnswers: [{ sessionId: 'a', attending: true }],
        });
        expect(storedPublicRsvpAnswer('e2')).toBeNull();
    });

    it('never keeps who replied or the note', () => {
        savePublicRsvpAnswer('e1', reply);
        const kept = JSON.stringify({ ...window.localStorage });
        for (const secret of ['Maria', '6900000000', 'example.com', 'Vegan']) expect(kept).not.toContain(secret);
    });

    it('ignores what it cannot read', () => {
        savePublicRsvpAnswer('e1', reply);
        const [key] = Object.keys(window.localStorage);
        for (const broken of ['{', '{}', '{"attending":"yes"}', 'null']) {
            window.localStorage.setItem(key, broken);
            expect(storedPublicRsvpAnswer('e1')).toBeNull();
        }
    });

    it('keeps the answer for this visit when the browser blocks storage', () => {
        vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
            throw new Error('blocked');
        });
        savePublicRsvpAnswer('e3', { ...reply, attendanceStatus: 'DECLINED', adultCount: 0, childCount: 0, sessionAnswers: undefined });
        expect(storedPublicRsvpAnswer('e3')).toEqual({ attending: false, adultCount: 0, childCount: 0, sessionAnswers: [] });
    });
});

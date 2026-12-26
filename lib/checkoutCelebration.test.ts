import { describe, expect, it } from 'vitest';

import { capabilitiesOf } from '@/lib/__fixtures__/eventCapabilities';
import { celebrationInviteHref, showsCheckoutCelebration } from '@/lib/checkoutCelebration';

describe('showsCheckoutCelebration', () => {
    it("celebrates a paid draft's activation when the wizard is on", () => {
        expect(showsCheckoutCelebration(true, { kind: 'ACTIVATION' })).toBe(true);
    });

    it("keeps today's page for upgrades, extensions and storage packs", () => {
        expect(showsCheckoutCelebration(true, { kind: 'UPGRADE' })).toBe(false);
        expect(showsCheckoutCelebration(true, { kind: 'EXTENSION' })).toBe(false);
        expect(showsCheckoutCelebration(true, { kind: 'STORAGE_PACK' })).toBe(false);
    });

    it('waits for the payment', () => {
        expect(showsCheckoutCelebration(true, null)).toBe(false);
    });

    it('stays off with the flag off', () => {
        expect(showsCheckoutCelebration(false, { kind: 'ACTIVATION' })).toBe(false);
    });
});

describe('celebrationInviteHref', () => {
    const full = capabilitiesOf([
        { moduleKey: 'posts', isEnabled: true },
        { moduleKey: 'gallery', isEnabled: true },
    ]);
    const lite = capabilitiesOf([{ moduleKey: 'wishbook', isEnabled: true }]);

    it('opens the share links of an event that takes guests', () => {
        expect(celebrationInviteHref({ id: 'e1', suspended: false, capabilities: full })).toBe('/events/e1/manage/qr');
    });

    it("opens the invitation's link on an invitation-only event", () => {
        const invitation = capabilitiesOf([{ moduleKey: 'save_my_date', isEnabled: true }]);
        expect(celebrationInviteHref({ id: 'e1', suspended: false, capabilities: invitation })).toBe('/events/e1/manage/qr');
    });

    it('offers no invite for a lite event, which takes no guests', () => {
        expect(celebrationInviteHref({ id: 'e1', suspended: false, capabilities: lite })).toBeNull();
    });

    it('offers no invite while the event loads', () => {
        expect(celebrationInviteHref(undefined)).toBeNull();
    });
});

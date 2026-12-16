import { describe, expect, it } from 'vitest';

import { CONTACT_LINK_KEYS, contactIconKeys } from '@/lib/invitation/contactLinks';

const empty = { phone: '', sms: '', email: '', facebook: '', instagram: '', tiktok: '' };

describe('contactIconKeys (KAN-326)', () => {
    it('gives guests only the filled-in links', () => {
        expect(contactIconKeys({ ...empty, email: 'a@b.gr' }, false)).toEqual([{ key: 'email', href: 'mailto:a@b.gr' }]);
        expect(contactIconKeys(empty, false)).toEqual([]);
    });

    it('gives the host all six, the empty ones without a link', () => {
        const icons = contactIconKeys({ ...empty, phone: '6912345678' }, true);
        expect(icons.map((icon) => icon.key)).toEqual([...CONTACT_LINK_KEYS]);
        expect(icons[0]).toEqual({ key: 'phone', href: 'tel:6912345678' });
        expect(icons[1]).toEqual({ key: 'sms', href: '' });
    });
});

describe('email links (KAN-333)', () => {
    it('links only one address', () => {
        expect(contactIconKeys({ ...empty, email: ' a@b.gr ' }, false)).toEqual([{ key: 'email', href: 'mailto:a@b.gr' }]);
        for (const email of ['abc', 'a b@c.gr', 'a@b@c', '@b.gr']) {
            expect(contactIconKeys({ ...empty, email }, false)).toEqual([]);
        }
    });

    it('keeps the icon for the host to fix a bad address, without a link', () => {
        const icons = contactIconKeys({ ...empty, email: 'abc' }, true);
        expect(icons.find((icon) => icon.key === 'email')).toEqual({ key: 'email', href: '' });
    });
});

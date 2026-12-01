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

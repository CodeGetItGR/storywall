import { cleanup, render, screen } from '@testing-library/react';
import type { ReactNode } from 'react';
import { afterEach, expect, it, vi } from 'vitest';

import { contactEditLink, ContactIcons } from '@/components/saveMyDate/invitation/sections/contact/ContactIcons';
import { INVITATION_LABELS } from '@/lib/invitation/labels';
import type { RenderContext } from '@/lib/invitation/render';
import type { InvitationSection } from '@/lib/invitation/sections';

afterEach(cleanup);

const seen: string[] = [];

function editLink(key: string, icon: ReactNode, label: string) {
    seen.push(`${key}:${label}`);
    return (
        <button key={key} type="button" aria-label={label}>
            {icon}
        </button>
    );
}

it('draws Instagram as its mark: a rounded square, a lens and a dot', () => {
    const fields = { phone: '', sms: '', email: '', facebook: '', instagram: 'instagram.com/example', tiktok: '' };
    render(<ContactIcons fields={fields} labels={INVITATION_LABELS.en} />);

    const link = screen.getByRole('link', { name: INVITATION_LABELS.en.contactInstagram });
    expect(link).toHaveAttribute('href', 'https://instagram.com/example');
    expect(link.querySelectorAll('rect')).toHaveLength(1);
    expect(link.querySelectorAll('circle')).toHaveLength(2);
    expect(link.querySelector('path')).toBeNull();
});

const empty = { phone: '', sms: '', email: '', facebook: '', instagram: '', tiktok: '' };

it('shows guests only the filled-in icons, as links', () => {
    render(<ContactIcons fields={{ ...empty, phone: '6912345678' }} labels={INVITATION_LABELS.en} />);
    expect(screen.getAllByRole('link')).toHaveLength(1);
});

it('hands the host every icon, the empty ones greyed and none of them a link (KAN-326)', () => {
    render(<ContactIcons fields={{ ...empty, phone: '6912345678' }} labels={INVITATION_LABELS.en} editLink={editLink} />);

    expect(seen).toEqual([
        `phone:${INVITATION_LABELS.en.contactPhone}`,
        `sms:${INVITATION_LABELS.en.contactSms}`,
        `email:${INVITATION_LABELS.en.contactEmail}`,
        `facebook:${INVITATION_LABELS.en.contactFacebook}`,
        `instagram:${INVITATION_LABELS.en.contactInstagram}`,
        `tiktok:${INVITATION_LABELS.en.contactTiktok}`,
    ]);
    expect(screen.queryAllByRole('link')).toHaveLength(0);
    expect(screen.getByRole('button', { name: INVITATION_LABELS.en.contactSms }).querySelector('[data-empty]')).not.toBeNull();
    expect(screen.getByRole('button', { name: INVITATION_LABELS.en.contactPhone }).querySelector('[data-empty]')).toBeNull();
});

it("gives the host's tool each link with its grey hint (KAN-326)", () => {
    const contactLink = vi.fn();
    const hint = vi.fn((_section: InvitationSection, path: string) => (path === 'partnerA.phone' ? '69XXXXXXXX' : undefined));
    const ctx = { canvasTools: { contactLink }, hint } as unknown as RenderContext;
    const section = { id: 's1', type: 'coupleContact' } as unknown as InvitationSection;

    const link = contactEditLink(ctx, section, { ...empty, phone: '6912' }, 'partnerA');
    link?.('phone', null, 'Phone');
    link?.('email', null, 'Email');

    expect(hint).toHaveBeenCalledWith(section, 'partnerA.phone');
    expect(contactLink).toHaveBeenNthCalledWith(
        1,
        { sectionId: 's1', partner: 'partnerA', key: 'phone', value: '6912', label: 'Phone', placeholder: '69XXXXXXXX' },
        null,
    );
    expect(contactLink).toHaveBeenNthCalledWith(
        2,
        { sectionId: 's1', partner: 'partnerA', key: 'email', value: '', label: 'Email', placeholder: undefined },
        null,
    );
});

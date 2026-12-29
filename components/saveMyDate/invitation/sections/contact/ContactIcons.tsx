import { Fragment, type ReactNode } from 'react';

import { type ContactFields, contactIconKeys, type ContactLinkKey, type ContactLinkTarget } from '@/lib/invitation/contactLinks';
import type { InvitationLabels } from '@/lib/invitation/labels';
import type { RenderContext } from '@/lib/invitation/render';
import type { InvitationSection } from '@/lib/invitation/sections';

const LABEL_KEYS = {
    phone: 'contactPhone',
    sms: 'contactSms',
    email: 'contactEmail',
    facebook: 'contactFacebook',
    instagram: 'contactInstagram',
    tiktok: 'contactTiktok',
} as const satisfies Record<ContactLinkKey, keyof InvitationLabels>;

const stroke = { fill: 'none', stroke: 'currentColor', strokeWidth: 1.7, strokeLinejoin: 'round' } as const;

const ICONS: Record<ContactLinkKey, ReactNode> = {
    phone: <path d="M6.5 3h3l1.5 4-2 2c1 2.5 3 4.5 5.5 5.5l2-2 4 1.5v3c0 1-1 2-2 2C9.5 19 4 13.5 4 6c0-1 1-3 2.5-3Z" {...stroke} />,
    sms: <path d="M4 5h16v11H9l-4 3.5V16H4V5Z" {...stroke} />,
    email: (
        <>
            <rect x="3" y="5" width="18" height="14" rx="2" fill="none" stroke="currentColor" strokeWidth={1.7} />
            <path d="M4 6.5l8 6 8-6" {...stroke} strokeLinecap="round" />
        </>
    ),
    facebook: (
        <>
            <path d="M3 12c0-5 4-8.5 9-8.5S21 7 21 12s-4 8.5-9 8.5c-1 0-2-.1-2.9-.4L4 21l1.3-4C4 15.5 3 14 3 12Z" {...stroke} />
            <path d="M8 12.3l2.2 2.1L16 9" {...stroke} strokeLinecap="round" />
        </>
    ),
    instagram: (
        <>
            <rect x="3.5" y="3.5" width="17" height="17" rx="5" {...stroke} />
            <circle cx="12" cy="12" r="3.8" {...stroke} />
            <circle cx="16.8" cy="7.2" r="1.1" fill="currentColor" />
        </>
    ),
    tiktok: (
        <>
            <path d="M14 4v10.6a3.4 3.4 0 1 1-2-3.1V4h2Z" {...stroke} />
            <path d="M14 4c.3 1.8 1.7 3.1 3.5 3.3" fill="none" stroke="currentColor" strokeWidth={1.7} strokeLinecap="round" />
        </>
    ),
};

export const contactLabel = (labels: InvitationLabels, key: ContactLinkKey): string => labels[LABEL_KEYS[key]];

export function ContactIcon({ name }: { name: ContactLinkKey }) {
    return (
        <svg viewBox="0 0 24 24" aria-hidden="true">
            {ICONS[name]}
        </svg>
    );
}

// In edit mode: wraps one icon in the editor's button.
export type ContactEditLink = (key: ContactLinkKey, icon: ReactNode, label: string) => ReactNode;

type ContactIconsProps = { fields: ContactFields; labels: InvitationLabels; editLink?: ContactEditLink };

// Round icon links for the ways a guest can reach someone. Empty when none are filled in. In edit mode all six show,
// the empty ones greyed, each the editor's button instead of a link (KAN-326).
export function ContactIcons({ fields, labels, editLink }: ContactIconsProps) {
    return (
        <div className="contact-icons">
            {contactIconKeys(fields, Boolean(editLink)).map(({ key, href }) => {
                const label = contactLabel(labels, key);
                const svg = <ContactIcon name={key} />;
                if (editLink) {
                    return (
                        <Fragment key={key}>
                            {editLink(
                                key,
                                <span className="contact-icon-link" data-empty={href ? undefined : true}>
                                    {svg}
                                </span>,
                                label,
                            )}
                        </Fragment>
                    );
                }
                return (
                    <a key={key} className="contact-icon-link" href={href} target="_blank" rel="noopener" title={label} aria-label={label}>
                        {svg}
                    </a>
                );
            })}
        </div>
    );
}

// The editor's contact tool for one contact person, when the editor set one, with each field's grey hint.
export function contactEditLink(
    ctx: RenderContext,
    section: InvitationSection,
    fields: ContactFields,
    partner?: ContactLinkTarget['partner'],
): ContactEditLink | undefined {
    const tool = ctx.canvasTools?.contactLink;
    if (!tool) return undefined;
    return (key, icon, label) => {
        const placeholder = ctx.hint?.(section, partner ? `${partner}.${key}` : key);
        return tool({ sectionId: section.id, partner, key, value: fields[key], label, placeholder }, icon);
    };
}

// The icon links of a contact person (old wedartContactLinksHtml), shared by
// the contact and couple contact sections. Only filled-in ones are shown.

export const CONTACT_LINK_KEYS = ['phone', 'sms', 'email', 'facebook', 'instagram', 'tiktok'] as const;

export type ContactLinkKey = (typeof CONTACT_LINK_KEYS)[number];

export type ContactFields = Record<ContactLinkKey, string>;

export type ContactLink = { key: ContactLinkKey; href: string };

const digits = (value: string) => value.trim().replace(/[^\d+]/g, '');

// One email address: something, an @, something, and no spaces (KAN-333).
export function isEmailAddress(value: string): boolean {
    return /^[^\s@]+@[^\s@]+$/.test(value.trim());
}

// What an email field saves when left: the address without spaces, empty to clear it, or null to refuse it.
export function checkedEmail(value: string): string | null {
    const trimmed = value.trim();
    return !trimmed || isEmailAddress(trimmed) ? trimmed : null;
}

function webLink(value: string): string {
    const trimmed = value.trim();
    if (!trimmed) return '';
    return /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed.replace(/^\/+/, '')}`;
}

function contactHref(key: ContactLinkKey, value: string): string {
    if (!value.trim()) return '';
    switch (key) {
        case 'phone':
            return `tel:${digits(value)}`;
        case 'sms':
            return `sms:${digits(value)}`;
        case 'email':
            // An address saved before the field checked it gets no link.
            return isEmailAddress(value) ? `mailto:${value.trim()}` : '';
        default:
            return webLink(value);
    }
}

// A phone a host typed as plain text: a link only when it holds exactly one number, so two numbers in one field are
// never dialled as one.
export function phoneTextHref(value: string): string {
    const numbers = value.match(/[+(]*\d[\d\s().-]*\d/g) ?? [];
    return numbers.length === 1 ? contactHref('phone', numbers[0]) : '';
}

// An email a host typed as plain text: a link only when it is one address.
export function emailTextHref(value: string): string {
    return contactHref('email', value);
}

export function contactLinks(fields: ContactFields): ContactLink[] {
    return CONTACT_LINK_KEYS.map((key) => ({ key, href: contactHref(key, fields[key]) })).filter((link) => link.href);
}

// The icons a contact person shows: guests get the filled-in ones; the host in edit mode gets all six, so an empty one
// can be tapped and filled in (KAN-326). An empty one has no link.
export function contactIconKeys(fields: ContactFields, editing: boolean): ContactLink[] {
    if (!editing) return contactLinks(fields);
    return CONTACT_LINK_KEYS.map((key) => ({ key, href: contactHref(key, fields[key]) }));
}

// One contact link the host fills in from the page (KAN-326). partner is set for the couple contact section.
export type ContactLinkTarget = {
    sectionId: string;
    partner?: 'partnerA' | 'partnerB';
    key: ContactLinkKey;
    value: string;
    // The icon's name for screen readers, in the invitation's language.
    label: string;
    // The field's grey hint while it is empty (KAN-294).
    placeholder?: string;
};

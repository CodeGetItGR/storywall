import type { AbstractIntlMessages } from 'next-intl';

// Namespaces the app's root layout (app/(main)) leaves out of the messages it
// sends to the browser, because no page outside the admin console reads them:
// the admin console gets them from its own layout, and the occasion, business,
// vendor type, wedding QR and new product pages live under app/(landing). i18n/appMessages.test.ts walks the
// app's import graph to keep this true.
//
// Only list a namespace here when nothing can build its keys at runtime.
// Spring sends some keys to translate (e.g. qrLink.default.*), so a namespace
// that never appears in the frontend code can still be needed.
export const APP_OMITTED_NAMESPACES = [
    'AdminPage',
    'OccasionPages',
    'ForBusinessPage',
    'QrWeddingPage',
    'VendorPages',
    'SiteHome',
    'SiteInvitation',
    'SiteSocialFeed',
    'SiteQr',
] as const;

// Parts of an omitted namespace that the app still reads: the partner application form,
// shown on the vendor page ("Become a partner"), and what all four products together save, on the plan step of
// publishing a design.
export const APP_KEPT_PARTS = ['ForBusinessPage.apply', 'SiteInvitation.extras.bundle'] as const;

export function pickAppMessages(messages: AbstractIntlMessages): AbstractIntlMessages {
    const picked = { ...messages };
    for (const namespace of APP_OMITTED_NAMESPACES) delete picked[namespace];
    for (const part of APP_KEPT_PARTS) {
        const keys = part.split('.');
        const found = keys.reduce<AbstractIntlMessages | string | undefined>(
            (source, key) => (typeof source === 'object' ? source[key] : undefined),
            messages,
        );
        if (found === undefined) continue;
        picked[keys[0]] = keys.slice(1).reduceRight<AbstractIntlMessages | string>((inner, key) => ({ [key]: inner }), found) as AbstractIntlMessages;
    }
    return picked;
}

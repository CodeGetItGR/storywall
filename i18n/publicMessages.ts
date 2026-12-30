import type { AbstractIntlMessages } from 'next-intl';

// Header the proxy sets on `/` and `/<locale>` requests, and on shared links
// that carry a language. i18n/request.ts reads it to render the page in that
// locale.
export const PUBLIC_LOCALE_HEADER = 'x-storywall-locale';

// Every namespace a client island on the landing page reads. Server-rendered
// sections use getTranslations and never need their messages on the client.
// i18n/publicMessages.test.ts walks the landing import graph to keep this
// list complete.
export const PUBLIC_CLIENT_NAMESPACES = [
    'LandingPage.hero',
    'LandingPage.shell',
    'LandingPage.features',
    'LandingPage.featureDetails',
    'LandingPage.reviews',
    'LandingPage.pricing',
    'LandingPage.stack',
    'LandingPage.imageAlts',
    'ImageAlt',
    'SiteShared',
    'LanguageSwitcher',
    'SiteNotice',
    'Modules',
    'Durations',
    'AccountDrawer',
    'NewsletterForm',
    'ForBusinessPage.apply',
    'CookieConsent',
    'PartnerCard',
    'PlanNames',
    'SaveMyDateStorefront',
    'PageErrorState.retry',
] as const;

function readPath(messages: AbstractIntlMessages, segments: string[]): AbstractIntlMessages | string | undefined {
    let current: AbstractIntlMessages | string | undefined = messages;
    for (const segment of segments) {
        if (typeof current !== 'object' || current === null) return undefined;
        current = current[segment];
    }
    return current;
}

function writePath(target: AbstractIntlMessages, segments: string[], value: AbstractIntlMessages | string): void {
    let current = target;
    for (const segment of segments.slice(0, -1)) {
        const next = current[segment];
        if (typeof next !== 'object' || next === null) current[segment] = {};
        current = current[segment] as AbstractIntlMessages;
    }
    current[segments[segments.length - 1]] = value;
}

// Only these namespaces (dotted paths allowed) out of a full catalog.
export function pickNamespaces(messages: AbstractIntlMessages, namespaces: readonly string[]): AbstractIntlMessages {
    const picked: AbstractIntlMessages = {};
    for (const namespace of namespaces) {
        const segments = namespace.split('.');
        const value = readPath(messages, segments);
        if (value !== undefined) writePath(picked, segments, value);
    }
    return picked;
}

// newLanding: whether the new landing pages show here. Where they don't, their words stay out of the page source.
export function pickPublicMessages(messages: AbstractIntlMessages, newLanding: boolean): AbstractIntlMessages {
    return pickNamespaces(
        messages,
        newLanding ? PUBLIC_CLIENT_NAMESPACES : PUBLIC_CLIENT_NAMESPACES.filter((namespace) => namespace !== 'SiteShared'),
    );
}

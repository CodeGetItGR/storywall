import type { Locale } from '@/i18n/config';
import { absoluteUrl, OG_IMAGE_PATH, SITE_URL, SOCIAL_PROFILES } from '@/lib/seo';

const ORGANIZATION_ID = `${SITE_URL}/#organization`;

export type FaqEntry = { q: string; a: string };
type Crumb = { name: string; url: string };

// The home page's facts: who StoryWall is, the site and the app. Only what stays true without maintenance, so no prices.
export function homeNodes({ locale, url, name, description }: { locale: Locale; url: string; name: string; description: string }) {
    return [
        {
            '@type': 'Organization',
            '@id': ORGANIZATION_ID,
            name,
            url: absoluteUrl('/'),
            logo: absoluteUrl('/apple-icon.png'),
            sameAs: SOCIAL_PROFILES.map(({ href }) => href),
        },
        {
            '@type': 'WebSite',
            '@id': `${SITE_URL}/#website`,
            name,
            url: absoluteUrl('/'),
            inLanguage: locale,
            publisher: { '@id': ORGANIZATION_ID },
        },
        {
            '@type': 'SoftwareApplication',
            name,
            url,
            description,
            image: absoluteUrl(OG_IMAGE_PATH),
            applicationCategory: 'SocialNetworkingApplication',
            operatingSystem: 'Web',
            inLanguage: locale,
            publisher: { '@id': ORGANIZATION_ID },
        },
    ];
}

function organizationNode() {
    return { '@type': 'Organization', '@id': ORGANIZATION_ID, name: 'StoryWall', url: absoluteUrl('/'), logo: absoluteUrl('/apple-icon.png') };
}

function webPageNode({ locale, url, title, description }: { locale: Locale; url: string; title: string; description: string }) {
    return {
        '@type': 'WebPage',
        '@id': `${url}#webpage`,
        url,
        name: title,
        description,
        inLanguage: locale,
        publisher: { '@id': ORGANIZATION_ID },
        breadcrumb: { '@id': `${url}#breadcrumb` },
    };
}

function breadcrumbNode(url: string, crumbs: Crumb[]) {
    return {
        '@type': 'BreadcrumbList',
        '@id': `${url}#breadcrumb`,
        itemListElement: crumbs.map((crumb, index) => ({ '@type': 'ListItem', position: index + 1, name: crumb.name, item: crumb.url })),
    };
}

export function faqPageNode(items: FaqEntry[]) {
    return {
        '@type': 'FAQPage',
        mainEntity: items.map((item) => ({ '@type': 'Question', name: item.q, acceptedAnswer: { '@type': 'Answer', text: item.a } })),
    };
}

type ServicePageGraphInput = {
    locale: Locale;
    // The page's canonical URL.
    url: string;
    // The page's name in the breadcrumb, after home.
    name: string;
    title: string;
    description: string;
    home: Crumb;
    // A page between home and this one in the breadcrumb, if any.
    parent?: Crumb | null;
    faq: FaqEntry[];
};

// A page about one service: the organization, the page, the service, a breadcrumb and the FAQ. No offers: prices come from config.
export function servicePageGraph({ locale, url, name, title, description, home, parent, faq }: ServicePageGraphInput) {
    return {
        '@context': 'https://schema.org',
        '@graph': [
            organizationNode(),
            webPageNode({ locale, url, title, description }),
            {
                '@type': 'Service',
                name: title,
                description,
                url,
                inLanguage: locale,
                provider: { '@id': ORGANIZATION_ID },
            },
            breadcrumbNode(url, [home, ...(parent ? [parent] : []), { name, url }]),
            faqPageNode(faq),
        ],
    };
}

type ProductPrice = { amountMinor: number; currency: string; from: boolean };
type ProductPageGraphInput = Omit<ServicePageGraphInput, 'faq' | 'parent'> & {
    // The same price the page shows. Null: no product, since one without an offer says nothing.
    price: ProductPrice | null;
};

// A page that sells one product: the organization, the page, a breadcrumb, and the product at its price. The FAQ writes
// its own data (SiteFaq).
export function productPageGraph({ locale, url, name, title, description, home, price }: ProductPageGraphInput) {
    return {
        '@context': 'https://schema.org',
        '@graph': [
            organizationNode(),
            webPageNode({ locale, url, title, description }),
            breadcrumbNode(url, [home, { name, url }]),
            ...(price ? [productNode({ url, name, description, price })] : []),
        ],
    };
}

function productNode({ url, name, description, price }: { url: string; name: string; description: string; price: ProductPrice }) {
    const amount = (price.amountMinor / 100).toFixed(2);
    const shared = { priceCurrency: price.currency, url, availability: 'https://schema.org/InStock', seller: { '@id': ORGANIZATION_ID } };
    return {
        '@type': 'Product',
        name,
        description,
        url,
        brand: { '@type': 'Brand', name: 'StoryWall' },
        // "From" on the page is the lowest of several prices.
        offers: price.from ? { '@type': 'AggregateOffer', lowPrice: amount, ...shared } : { '@type': 'Offer', price: amount, ...shared },
    };
}

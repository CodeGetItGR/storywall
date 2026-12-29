import { describe, expect, it } from 'vitest';

import { SITE_URL } from '@/lib/seo';
import { faqPageNode, productPageGraph, servicePageGraph } from '@/lib/structuredData';

describe('faqPageNode', () => {
    it('turns each question and answer into a Question', () => {
        expect(faqPageNode([{ q: 'Q1', a: 'A1' }])).toEqual({
            '@type': 'FAQPage',
            mainEntity: [{ '@type': 'Question', name: 'Q1', acceptedAnswer: { '@type': 'Answer', text: 'A1' } }],
        });
    });
});

describe('servicePageGraph', () => {
    const url = `${SITE_URL}/el/qr-code-gamou`;
    const graph = servicePageGraph({
        locale: 'el',
        url,
        name: 'QR γάμου',
        title: 'T',
        description: 'D',
        home: { name: 'Αρχική', url: `${SITE_URL}/el` },
        faq: [{ q: 'Q1', a: 'A1' }],
    });

    it('names StoryWall as the provider of the service', () => {
        expect(graph['@graph']).toContainEqual({
            '@type': 'Organization',
            '@id': `${SITE_URL}/#organization`,
            name: 'StoryWall',
            url: SITE_URL,
            logo: `${SITE_URL}/apple-icon.png`,
        });
        expect(graph['@graph']).toContainEqual({
            '@type': 'Service',
            name: 'T',
            description: 'D',
            url,
            inLanguage: 'el',
            provider: { '@id': `${SITE_URL}/#organization` },
        });
    });

    it('describes the page itself, published by StoryWall', () => {
        expect(graph['@graph']).toContainEqual({
            '@type': 'WebPage',
            '@id': `${url}#webpage`,
            url,
            name: 'T',
            description: 'D',
            inLanguage: 'el',
            publisher: { '@id': `${SITE_URL}/#organization` },
            breadcrumb: { '@id': `${url}#breadcrumb` },
        });
    });

    it('leads the breadcrumb from home to the page', () => {
        expect(graph['@graph']).toContainEqual({
            '@type': 'BreadcrumbList',
            '@id': `${url}#breadcrumb`,
            itemListElement: [
                { '@type': 'ListItem', position: 1, name: 'Αρχική', item: `${SITE_URL}/el` },
                { '@type': 'ListItem', position: 2, name: 'QR γάμου', item: url },
            ],
        });
    });

    it('includes the FAQ and no offers', () => {
        expect(graph['@graph']).toContainEqual(faqPageNode([{ q: 'Q1', a: 'A1' }]));
        expect(JSON.stringify(graph)).not.toContain('Offer');
    });
});

describe('productPageGraph', () => {
    const url = `${SITE_URL}/social-feed`;
    const page = { locale: 'en' as const, url, name: 'Social Feed', title: 'T', description: 'D', home: { name: 'Home', url: SITE_URL } };
    const product = (price: Parameters<typeof productPageGraph>[0]['price']) =>
        productPageGraph({ ...page, price })['@graph'].find((node) => node['@type'] === 'Product');

    it('offers the product at its one price', () => {
        expect(product({ amountMinor: 8950, currency: 'EUR', from: false })).toMatchObject({
            name: 'Social Feed',
            offers: { '@type': 'Offer', price: '89.50', priceCurrency: 'EUR', url },
        });
    });

    it('gives the lowest price when the page says "from"', () => {
        const { offers } = product({ amountMinor: 8900, currency: 'EUR', from: true }) as unknown as { offers: Record<string, unknown> };
        expect(offers).toMatchObject({ '@type': 'AggregateOffer', lowPrice: '89.00' });
        expect(offers).not.toHaveProperty('price');
    });

    it('names no product without a price', () => {
        expect(product(null)).toBeUndefined();
    });
});

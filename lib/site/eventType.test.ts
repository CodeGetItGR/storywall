import { describe, expect, it } from 'vitest';

import { openingSale, pickedTypeUrl, requestedEventType, saleFor, siteTypeHref } from '@/lib/site/eventType';
import type { SiteTypeSale } from '@/lib/site/prices';

const sale = (eventType: SiteTypeSale['eventType']): SiteTypeSale => ({ eventType, sold: [], photoSpace: null });
const SALES = [sale('BAPTISM'), sale('WEDDING'), sale('BABY_SHOWER')];

describe('requestedEventType', () => {
    it.each([
        [{}, null],
        [{ type: 'birthday' }, 'birthday'],
        [{ type: 'Baby_Shower' }, 'baby-shower'],
        [{ type: ['birthday', 'wedding'] }, 'birthday'],
        [{ type: ' ' }, null],
    ])('reads %j as %s', async (searchParams, slug) => {
        expect(await requestedEventType(Promise.resolve(searchParams))).toBe(slug);
    });
});

describe('the event type a page opens on', () => {
    it('is the wedding, or the first on sale', () => {
        expect(openingSale(SALES)?.eventType).toBe('WEDDING');
        expect(openingSale([sale('BIRTHDAY'), sale('BAPTISM')])?.eventType).toBe('BIRTHDAY');
        expect(openingSale([])).toBeNull();
    });

    it('is the one asked for while it is on sale', () => {
        expect(saleFor(SALES, 'baby-shower')?.eventType).toBe('BABY_SHOWER');
        for (const slug of ['graduation', 'nonsense', null]) expect(saleFor(SALES, slug)?.eventType).toBe('WEDDING');
    });
});

describe('siteTypeHref', () => {
    const birthday = (href: string) => siteTypeHref(href, 'BIRTHDAY', 'WEDDING');

    it.each([
        ['/events/new', '/events/new?type=birthday'],
        ['/events/new?product=INVITATION', '/events/new?product=INVITATION&type=birthday'],
        ['/', '/?type=birthday'],
        ['/el#paketa', '/el?type=birthday#paketa'],
        ['/el/social-feed', '/el/social-feed?type=birthday'],
        ['/digital-invitations', '/digital-invitations?type=birthday'],
    ])('takes the picked type along: %s', (href, expected) => {
        expect(birthday(href)).toBe(expected);
    });

    it.each([
        '#paketa',
        '/weddings',
        '/login',
        '/demo/wedding/feed',
        '/try?design=elia',
        'https://example.com/events/new',
        'mailto:help@example.com',
        '/events/new?type=wedding',
    ])('leaves every other link as it is: %s', (href) => {
        expect(birthday(href)).toBe(href);
    });

    it('names the opening type only to the create page', () => {
        expect(siteTypeHref('/events/new', 'WEDDING', 'WEDDING')).toBe('/events/new?type=wedding');
        expect(siteTypeHref('/el/social-feed', 'WEDDING', 'WEDDING')).toBe('/el/social-feed');
    });

    it('changes nothing while no type is known', () => {
        expect(siteTypeHref('/events/new', null, null)).toBe('/events/new');
    });
});

describe('pickedTypeUrl', () => {
    it('keeps the rest of the address', () => {
        expect(pickedTypeUrl('https://site.test/el?utm_source=ad&type=baptism#paketa', 'BIRTHDAY', 'WEDDING')).toBe(
            '/el?utm_source=ad&type=birthday#paketa',
        );
    });

    it('is the plain page for the type it opens on', () => {
        expect(pickedTypeUrl('https://site.test/el?type=birthday', 'WEDDING', 'WEDDING')).toBe('/el');
    });
});

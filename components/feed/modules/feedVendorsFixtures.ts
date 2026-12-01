import type { VendorRowDto } from '@/lib/api/types';

// Sample vendors for the feed's Vendors block stories and tests (KAN-296): an approved partner with contacts and the
// ask, a vendor with a logo and links, and one with neither.
export const FEED_VENDORS: VendorRowDto[] = [
    {
        id: 'ven-lens',
        memberId: 'mem-lens',
        vendorType: 'PHOTOGRAPHER',
        businessName: 'Lens & Light',
        description: 'Wedding and baptism photography across Greece.',
        serviceTags: ['DRONE', 'ALBUM'],
        instagram: 'lensandlight',
        website: 'https://lensandlight.example.com',
        link: '@lensandlight',
        phone: '+30 691 234 5678',
        email: 'hello@lensandlight.example.com',
        logoUrl: '/landing/decor-03.webp',
        bannerUrl: null,
        joinedAt: '2026-10-01T10:00:00Z',
        inquiry: { canAsk: true, sentAt: null },
    },
    {
        id: 'ven-bloom',
        memberId: 'mem-bloom',
        vendorType: 'DECORATION',
        businessName: 'Bloom Atelier',
        description: null,
        serviceTags: ['FLOWERS'],
        instagram: 'bloomatelier',
        website: null,
        link: '@bloomatelier',
        logoUrl: null,
        joinedAt: '2026-10-02T10:00:00Z',
    },
    {
        id: 'ven-nikos',
        memberId: 'mem-nikos',
        vendorType: 'MUSIC',
        businessName: 'DJ Nikos',
        link: null,
        logoUrl: null,
        joinedAt: '2026-10-03T10:00:00Z',
    },
];

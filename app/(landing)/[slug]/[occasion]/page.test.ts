// @vitest-environment node
import { afterEach, describe, expect, it, vi } from 'vitest';

vi.mock('@/components/occasions/OccasionPage', () => ({ OccasionPage: () => null }));
vi.mock('@/lib/occasionMetadata', () => ({ getOccasionMetadata: vi.fn() }));

import LocalizedOccasionPage from '@/app/(landing)/[slug]/[occasion]/page';

function open(slug: string, occasion: string) {
    return LocalizedOccasionPage({ params: Promise.resolve({ slug, occasion }) });
}

afterEach(() => {
    vi.unstubAllEnvs();
});

describe('LocalizedOccasionPage', () => {
    it.each(['digital-invitations', 'qr-photo-sharing'])('sends /en/%s to its English page for good', async (slug) => {
        await expect(open('en', slug)).rejects.toMatchObject({ digest: expect.stringContaining(`;/${slug};308;`) });
    });

    it('has no product page to send to on production until launch', async () => {
        vi.stubEnv('VERCEL_ENV', 'production');
        vi.stubEnv('NEXT_PUBLIC_APP_ENV', '');
        await expect(open('en', 'digital-invitations')).rejects.toMatchObject({ digest: expect.stringContaining('404') });
    });

    it('sends /en/qr-code-for-wedding-photos to /qr-code-for-wedding-photos for good', async () => {
        await expect(open('en', 'qr-code-for-wedding-photos')).rejects.toMatchObject({
            digest: expect.stringContaining(';/qr-code-for-wedding-photos;308;'),
        });
    });

    it('has no wedding QR page under the Greek locale with the English slug', async () => {
        await expect(open('el', 'qr-code-for-wedding-photos')).rejects.toMatchObject({ digest: expect.stringContaining('404') });
    });
});

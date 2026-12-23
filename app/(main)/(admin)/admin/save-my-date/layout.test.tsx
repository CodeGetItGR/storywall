import { afterEach, describe, expect, it, vi } from 'vitest';

vi.mock('next/navigation', () => ({
    notFound: () => {
        throw new Error('NEXT_NOT_FOUND');
    },
    redirect: (path: string) => {
        throw new Error(`NEXT_REDIRECT ${path}`);
    },
}));
vi.mock('@/components/admin/saveMyDate/SaveMyDateAdminShell', () => ({ SaveMyDateAdminShell: () => null }));

import SaveMyDateAdminLayout, { metadata } from './layout';
import SaveMyDateAdminPage from './page';

afterEach(() => {
    vi.unstubAllEnvs();
});

// KAN-201: the Save my date admin opens everywhere, the production site included, and is never indexed.
describe('Save my date admin route', () => {
    it('renders on the production site, noindex', () => {
        vi.stubEnv('VERCEL_ENV', 'production');
        vi.stubEnv('NEXT_PUBLIC_APP_ENV', '');
        expect(SaveMyDateAdminLayout({ children: null })).toBeTruthy();
        expect(metadata.robots).toMatchObject({ index: false });
    });

    it('opens on Themes', () => {
        expect(() => SaveMyDateAdminPage()).toThrow('NEXT_REDIRECT /admin/save-my-date/themes');
    });
});

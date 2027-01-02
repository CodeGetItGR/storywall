import { afterEach, describe, expect, it, vi } from 'vitest';

const get = vi.hoisted(() => vi.fn());
vi.mock('@/lib/api/client', () => ({ api: { get } }));

import { platformModulesDataProvider } from '@/lib/refine/platformModulesDataProvider';

afterEach(() => {
    vi.unstubAllEnvs();
});

// The invitation is on sale, so the admin can put its module on plans and add-ons on the production site too.
describe('platformModulesDataProvider on the production site', () => {
    it('lists the Save my date module', async () => {
        vi.stubEnv('VERCEL_ENV', 'production');
        vi.stubEnv('NEXT_PUBLIC_APP_ENV', '');
        get.mockResolvedValue([{ moduleKey: 'rsvp' }, { moduleKey: 'save_my_date' }]);

        const { data, total } = await platformModulesDataProvider.getList({ resource: 'platform-modules' });
        const one = await platformModulesDataProvider.getOne({ resource: 'platform-modules', id: 'save_my_date' });

        expect(data.map((module_) => module_.moduleKey)).toEqual(['rsvp', 'save_my_date']);
        expect(total).toBe(2);
        expect(one.data).toEqual({ moduleKey: 'save_my_date' });
    });
});

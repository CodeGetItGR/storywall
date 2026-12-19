import { beforeEach, describe, expect, it, vi } from 'vitest';

import { fetchEventTypeModuleKeys } from '@/hooks/useEventTypeModules';

const mocks = vi.hoisted(() => ({ get: vi.fn() }));

vi.mock('@/lib/api/client', () => ({ api: { get: mocks.get } }));

describe('fetchEventTypeModuleKeys', () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    it("reads the type's modules and leaves out the ones it doesn't support", async () => {
        mocks.get.mockResolvedValue([
            { moduleKey: 'posts', applicability: 'DEFAULT_ON' },
            { moduleKey: 'rsvp', applicability: 'OPTIONAL' },
            { moduleKey: 'theme', applicability: 'UNSUPPORTED' },
        ]);

        await expect(fetchEventTypeModuleKeys('WEDDING')).resolves.toEqual(['posts', 'rsvp']);
        expect(mocks.get).toHaveBeenCalledWith('/api/event-types/WEDDING/modules');
    });
});

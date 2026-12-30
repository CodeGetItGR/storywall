import { renderHook } from '@testing-library/react';
import { expect, it, vi } from 'vitest';

import { useAdminEvents } from '@/hooks/useAdminEvents';
import { useEventsPanel } from '@/hooks/useEventsPanel';

vi.mock('@/hooks/useAdminEvents', () => ({ useAdminEvents: vi.fn(() => ({ data: undefined })) }));
vi.mock('@/components/admin/AdminNavigationContext', () => ({ useAdminNavigation: () => ({ focus: { planCode: 'WEDDING_FEED_100' } }) }));

it('opens on the events of the plan it was sent to', () => {
    renderHook(() => useEventsPanel());
    expect(vi.mocked(useAdminEvents).mock.calls[0][0].filters.planCode).toBe('WEDDING_FEED_100');
});

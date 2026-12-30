import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook } from '@testing-library/react';
import type { ReactNode } from 'react';
import { describe, expect, it, vi } from 'vitest';

import { eventKeys } from '@/hooks/useEvent';
import { useModuleReadable } from '@/hooks/useModuleReadable';
import { useModuleReadableForSetup } from '@/hooks/useModuleReadableForSetup';

vi.mock('@/hooks/useAuth', () => ({ useAuth: () => ({ isAuthenticated: true }) }));

function readable(event: object) {
    const client = new QueryClient({ defaultOptions: { queries: { retry: false, staleTime: Infinity } } });
    client.setQueryData(eventKeys.detail('e-1'), { id: 'e-1', deletedAt: null, ...event });
    const wrapper = ({ children }: { children: ReactNode }) => <QueryClientProvider client={client}>{children}</QueryClientProvider>;
    return renderHook(() => ({ setup: useModuleReadableForSetup('e-1', 'wishlist'), normal: useModuleReadable('e-1', 'wishlist') }), { wrapper })
        .result.current;
}

const module_ = (moduleKey: string, isAvailable: boolean, isAvailableForSetup?: boolean) => ({
    moduleKey,
    isEnabled: true,
    isAvailable,
    isAvailableForSetup,
});

describe('useModuleReadableForSetup', () => {
    it("reads what an unpaid invitation's host sets up, while every other screen still sees it closed", () => {
        const modules = [module_('save_my_date', false, true), module_('wishlist', false, true)];
        expect(readable({ status: 'DRAFT', modules })).toEqual({ setup: true, normal: false });
    });

    it('stays closed on a draft without the invitation and from an older server', () => {
        expect(readable({ status: 'DRAFT', modules: [module_('save_my_date', false, false), module_('wishlist', false, true)] }).setup).toBe(false);
        expect(readable({ status: 'DRAFT', modules: [module_('save_my_date', false), module_('wishlist', false)] }).setup).toBe(false);
    });

    it('is the normal answer on a published event', () => {
        expect(readable({ status: 'ACTIVE', modules: [module_('wishlist', true, true)] })).toEqual({ setup: true, normal: true });
        expect(readable({ status: 'ACTIVE', modules: [module_('wishlist', false, true)] })).toEqual({ setup: false, normal: false });
    });
});

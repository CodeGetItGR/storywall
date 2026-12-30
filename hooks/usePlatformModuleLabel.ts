'use client';

import { useAdminPlatformModules } from '@/hooks/useAdmin';
import { useLocalizedModuleLabel } from '@/hooks/useLocalizedModuleLabel';
import type { PlatformModuleResponseDto } from '@/lib/api/types';

const NO_MODULES: PlatformModuleResponseDto[] = [];

// Names any module, also one the event type at hand doesn't offer.
export function usePlatformModuleLabel() {
    const { data } = useAdminPlatformModules();
    return useLocalizedModuleLabel(data ?? NO_MODULES);
}

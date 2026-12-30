import { renderHook } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import type { ReactNode } from 'react';
import { describe, expect, it, vi } from 'vitest';

import { eventPlanFixture, extensionFixture } from '@/components/admin/__fixtures__/extensionPlans';
import { usePlanNoticeLines } from '@/hooks/usePlanNoticeLines';
import messages from '@/messages/en.json';

// A module the app has no name of its own for yet. The platform's list has been renamed since the plans were read.
const GUEST_GAMES = { id: 'm1', moduleKey: 'guest_games', name: 'Games night', description: null, isEnabled: true, sortOrder: 0 };
vi.mock('@/hooks/useAdmin', () => ({ useAdminPlatformModules: () => ({ data: [GUEST_GAMES] }) }));

const sold = (priceAmountMinor: number) => [extensionFixture({ kind: 'INITIAL', priceAmountMinor })];
const small = eventPlanFixture({ id: 'small', name: 'Small', moduleKeys: ['guest_games'], initialOptions: sold(2_900), extensionOptions: sold(900) });
const big = eventPlanFixture({ id: 'big', name: 'Big', moduleKeys: ['posts'], initialOptions: sold(9_900) });
const plans = [small, big];

function wrapper({ children }: { children: ReactNode }) {
    return (
        <NextIntlClientProvider locale="en" messages={messages}>
            {children}
        </NextIntlClientProvider>
    );
}

describe('usePlanNoticeLines', () => {
    it("names a module as the platform's list does, like a refusal", () => {
        const offered = [{ ...GUEST_GAMES, name: 'guest_games' }];
        const { result } = renderHook(() => usePlanNoticeLines(plans, offered), { wrapper });
        expect(result.current.noticeLines(small)).toEqual(['No upgrade from Small to Big. Missing: Games night.']);
    });

    it('speaks only of the modules the event type offers', () => {
        const { result } = renderHook(() => usePlanNoticeLines(plans, []), { wrapper });
        expect(result.current.noticeLines(small)).toEqual([]);
    });
});

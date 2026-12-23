import { cleanup, render, screen } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { PlanEditorAddonsSection } from '@/components/admin/PlanEditorAddonsSection';
import type { PaidServiceResponseDto, PlanTierResponseDto, PlatformModuleResponseDto } from '@/lib/api/types';
import messages from '@/messages/en.json';

const modules = ['posts', 'save_my_date'].map(
    (moduleKey, sortOrder) => ({ id: moduleKey, moduleKey, name: moduleKey, description: null, isEnabled: true, sortOrder }) as PlatformModuleResponseDto,
);

function unlock(planTierIds: string[]) {
    return {
        id: 'svc',
        code: 'SMD',
        kind: 'MODULE_UNLOCK',
        name: 'Online invitation',
        priceAmountMinor: 2900,
        priceCurrency: 'EUR',
        billingPeriod: 'ONE_TIME',
        grantsModuleKey: 'save_my_date',
        planTierIds,
    } as unknown as PaidServiceResponseDto;
}

function renderSection(moduleKeys: string[], unlocks: PaidServiceResponseDto[]) {
    return render(
        <NextIntlClientProvider locale="en" messages={messages}>
            <PlanEditorAddonsSection
                id="addons"
                plan={{ id: 'p1', moduleKeys } as unknown as PlanTierResponseDto}
                orderedModules={modules.filter((module_) => module_.moduleKey === 'save_my_date' || moduleKeys.includes(module_.moduleKey))}
                moduleUnlocks={unlocks}
                unlockDraft={null}
                onOpenUnlockEditorAction={vi.fn()}
                onCloseUnlockEditorAction={vi.fn()}
                onUpdateUnlockDraftAction={vi.fn()}
                onCreateUnlockAction={vi.fn()}
                canCreateUnlock={false}
                isCreatingUnlock={false}
                onUnlockAction={vi.fn()}
                isUpdatingUnlocks={false}
            />
        </NextIntlClientProvider>,
    );
}

const copy = messages.AdminPage.plans.modules;

afterEach(cleanup);

// The invitation is sold as an add-on only with the feed (posts), so the editor doesn't offer it elsewhere.
describe('PlanEditorAddonsSection', () => {
    it('sells the invitation on a plan with the feed', () => {
        renderSection(['posts'], [unlock([])]);
        expect(screen.getByText(copy.paidAddon)).toBeInTheDocument();
    });

    it('neither shows it as sold nor offers it on a plan without the feed', () => {
        renderSection([], [unlock([])]);
        expect(screen.getByText(copy.unavailable)).toBeInTheDocument();
        expect(screen.queryAllByRole('button')).toEqual([]);
        cleanup();
        renderSection([], [unlock(['other-plan'])]);
        expect(screen.queryAllByRole('button')).toEqual([]);
    });

    it('still lets an admin take it off a plan it was put on', () => {
        renderSection([], [unlock(['p1'])]);
        expect(screen.getByText(copy.unavailable)).toBeInTheDocument();
        expect(screen.getAllByRole('button')).toHaveLength(1);
    });
});

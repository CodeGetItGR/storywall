import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import React from 'react';
import { describe, expect, it, vi } from 'vitest';

import { type EditableCell, usePlanModuleCellDraft } from '@/hooks/usePlanModuleCellDraft';
import type { PlanTierResponseDto } from '@/lib/api/types';

const apiPatch = vi.fn().mockResolvedValue({});
const apiPut = vi.fn().mockResolvedValue({});
vi.mock('@/lib/api/client', () => ({ api: { patch: (...a: unknown[]) => apiPatch(...a), put: (...a: unknown[]) => apiPut(...a) } }));
const readPlansAgain = vi.fn().mockResolvedValue(undefined);
vi.mock('@refinedev/core', () => ({ useInvalidate: () => readPlansAgain }));
vi.mock('next-intl', () => ({
    useTranslations: () => (key: string, values?: Record<string, unknown>) => (values ? `${key}:${JSON.stringify(values)}` : key),
}));
vi.mock('@/hooks/useAppConfig', async (importOriginal) => ({ ...(await importOriginal<object>()), invalidatePublicConfig: vi.fn() }));

const VENDORS_CONFIG = { maxVendors: 5, accessDaysAfterEvent: 30, proStorageBytes: 5368709120, allowedTypes: ['PLANNER', 'PHOTOGRAPHER', 'MUSIC'] };

const cell: EditableCell = {
    planId: 'p1',
    moduleKey: 'vendors',
    kind: 'included',
    config: VENDORS_CONFIG,
    seedConfig: VENDORS_CONFIG,
    lockedOnKeys: [],
};
const plan = { id: 'p1', name: 'Plus', moduleKeys: ['vendors'] } as PlanTierResponseDto;

function wrapper({ children }: { children: React.ReactNode }) {
    return <QueryClientProvider client={new QueryClient()}>{children}</QueryClientProvider>;
}

async function saveAfter(edit: (draft: ReturnType<typeof usePlanModuleCellDraft>) => void) {
    apiPatch.mockClear();
    const { result } = renderHook(() => usePlanModuleCellDraft({ cell, plan, onSavedAction: vi.fn() }), { wrapper });
    act(() => edit(result.current));
    act(() => result.current.requestSave());
    await act(async () => {
        await result.current.confirmSave();
    });
    return result;
}

describe('usePlanModuleCellDraft with the vendors module', () => {
    it('sends all four keys when one number is edited', async () => {
        await saveAfter((draft) => draft.handleLimitValueChange('maxVendors', '8'));

        expect(apiPatch).toHaveBeenCalledTimes(1);
        const [path, body] = apiPatch.mock.calls[0] as [string, { defaultConfig: Record<string, unknown> }];
        expect(path).toBe('/api/admin/plan-tiers/p1/modules/vendors');
        expect(body.defaultConfig).toEqual({ ...VENDORS_CONFIG, maxVendors: 8 });
        expect(Object.keys(body.defaultConfig).sort()).toEqual(['accessDaysAfterEvent', 'allowedTypes', 'maxVendors', 'proStorageBytes']);
    });

    it('sends vendor types ticked and unticked together with the unchanged numbers', async () => {
        await saveAfter((draft) => {
            draft.handleTypeChange('allowedTypes', 'PLANNER', false);
        });
        let [, body] = apiPatch.mock.calls[0] as [string, { defaultConfig: Record<string, unknown> }];
        expect(body.defaultConfig).toEqual({
            maxVendors: 5,
            accessDaysAfterEvent: 30,
            proStorageBytes: 5368709120,
            allowedTypes: ['PHOTOGRAPHER', 'MUSIC'],
        });

        await saveAfter((draft) => draft.handleTypeChange('allowedTypes', 'VENUE', true));
        [, body] = apiPatch.mock.calls[0] as [string, { defaultConfig: Record<string, unknown> }];
        expect(body.defaultConfig.allowedTypes).toEqual(['PLANNER', 'VENUE', 'PHOTOGRAPHER', 'MUSIC']);
    });

    it('lists the types change in words before saving', () => {
        const { result } = renderHook(() => usePlanModuleCellDraft({ cell, plan, onSavedAction: vi.fn() }), { wrapper });
        act(() => result.current.handleTypeChange('allowedTypes', 'MUSIC', false));
        act(() => result.current.requestSave());
        expect(result.current.pending?.changes).toEqual([
            {
                key: 'plans.grid.cell.fields.allowedTypes',
                before: 'collaborations.feedCard.roles.PLANNER, collaborations.feedCard.roles.PHOTOGRAPHER, collaborations.feedCard.roles.MUSIC',
                after: 'collaborations.feedCard.roles.PLANNER, collaborations.feedCard.roles.PHOTOGRAPHER',
            },
        ]);
    });

    it('has nothing to save when a type is ticked and unticked again', () => {
        const { result } = renderHook(() => usePlanModuleCellDraft({ cell, plan, onSavedAction: vi.fn() }), { wrapper });
        act(() => result.current.handleTypeChange('allowedTypes', 'VENUE', true));
        expect(result.current.canSave).toBe(true);
        act(() => result.current.handleTypeChange('allowedTypes', 'VENUE', false));
        expect(result.current.canSave).toBe(false);
    });

    it('sends storage in bytes', async () => {
        await saveAfter((draft) => draft.handleLimitValueChange('proStorageBytes', '10 GB'));

        const [, body] = apiPatch.mock.calls[0] as [string, { defaultConfig: Record<string, unknown> }];
        expect(body.defaultConfig).toEqual({ ...VENDORS_CONFIG, proStorageBytes: 10 * 1024 ** 3 });
    });

    it('does not save a blank or out-of-range number', () => {
        const { result } = renderHook(() => usePlanModuleCellDraft({ cell, plan, onSavedAction: vi.fn() }), { wrapper });
        act(() => result.current.handleLimitValueChange('accessDaysAfterEvent', ''));
        expect(result.current.canSave).toBe(false);
        expect(result.current.fieldErrors.accessDaysAfterEvent).toBeTruthy();

        act(() => result.current.handleLimitValueChange('accessDaysAfterEvent', '2147483648'));
        expect(result.current.canSave).toBe(false);

        act(() => result.current.handleLimitValueChange('accessDaysAfterEvent', '0'));
        expect(result.current.canSave).toBe(true);
        expect(result.current.fieldErrors.accessDaysAfterEvent).toBeUndefined();
    });
});

describe('usePlanModuleCellDraft with a module another one brings', () => {
    function openSchedule(moduleKeys: string[]) {
        const schedule = {
            planId: 'p1',
            moduleKey: 'schedule',
            kind: moduleKeys.includes('schedule') ? 'included' : 'excluded',
            config: {},
            seedConfig: {},
        } as EditableCell;
        const onPlan = { id: 'p1', name: 'Plus', moduleKeys } as PlanTierResponseDto;
        return renderHook(() => usePlanModuleCellDraft({ cell: schedule, plan: onPlan, onSavedAction: vi.fn() }), { wrapper }).result;
    }

    it('stays on, and names Posts when the invitation brings it too', () => {
        const result = openSchedule(['save_my_date', 'posts', 'schedule']);
        expect(result.current.bringer).toBe('posts');

        act(() => result.current.handleIncludedChange(false));
        expect(result.current.included).toBe(true);
        expect(result.current.canSave).toBe(false);
    });

    it('leaves its settings editable', () => {
        const result = openSchedule(['save_my_date', 'schedule']);
        act(() => result.current.handleLimitModeChange('maxSections', true));
        expect(result.current.canSave).toBe(true);
    });

    it('can be switched off once nothing brings it', () => {
        const result = openSchedule(['schedule', 'gallery']);
        expect(result.current.bringer).toBeNull();

        act(() => result.current.handleIncludedChange(false));
        expect(result.current.included).toBe(false);
        expect(result.current.canSave).toBe(true);
    });

    // A plan saved before the server added the modules by itself.
    it('is added by a save when the plan lacks it', async () => {
        const result = openSchedule(['posts']);
        expect(result.current.included).toBe(true);

        act(() => result.current.requestSave());
        expect(result.current.pending).toMatchObject({ includedBefore: false, includedAfter: true });
        await act(async () => {
            await result.current.confirmSave();
        });
        expect(apiPut).toHaveBeenCalledWith('/api/admin/plan-tiers/p1/modules', { moduleKeys: ['posts', 'schedule'] });
    });
});

describe('usePlanModuleCellDraft confirming a save', () => {
    const invitation = { planId: 'p1', moduleKey: 'save_my_date', kind: 'included', config: {}, seedConfig: {} } as EditableCell;
    const onPlan = { id: 'p1', name: 'Plus', moduleKeys: ['save_my_date', 'schedule', 'rsvp', 'gallery'] } as PlanTierResponseDto;

    it('holds the plan as it is and as the save would leave it', () => {
        const { result } = renderHook(() => usePlanModuleCellDraft({ cell: invitation, plan: onPlan, onSavedAction: vi.fn() }), { wrapper });
        act(() => result.current.handleIncludedChange(false));
        act(() => result.current.requestSave());
        expect(result.current.pending?.planBefore.moduleKeys).toEqual(onPlan.moduleKeys);
        expect(result.current.pending?.planAfter.moduleKeys).toEqual(['gallery']);
    });

    it('holds the settings on both sides, and leaves the modules alone when only a setting changes', () => {
        const { result } = renderHook(() => usePlanModuleCellDraft({ cell, plan, onSavedAction: vi.fn() }), { wrapper });
        act(() => result.current.handleLimitValueChange('maxVendors', '2'));
        act(() => result.current.requestSave());
        expect(result.current.pending?.planBefore.moduleConfigs).toEqual({ vendors: VENDORS_CONFIG });
        expect(result.current.pending?.planAfter).toMatchObject({ moduleKeys: ['vendors'], moduleConfigs: { vendors: { maxVendors: 2 } } });
    });

    it('stays open when the save is refused, reads the plans again, and forgets the error on the next one', async () => {
        const onSavedAction = vi.fn();
        const { result } = renderHook(() => usePlanModuleCellDraft({ cell: invitation, plan: onPlan, onSavedAction }), { wrapper });
        act(() => result.current.handleIncludedChange(false));
        act(() => result.current.requestSave());
        apiPut.mockRejectedValueOnce(new Error('refused'));
        readPlansAgain.mockClear();
        await act(async () => {
            await result.current.confirmSave();
        });
        expect(result.current.pending).not.toBeNull();
        expect(onSavedAction).not.toHaveBeenCalled();
        expect(readPlansAgain).toHaveBeenCalledTimes(1);
        await waitFor(() => expect(result.current.error).toEqual(new Error('refused')));

        act(() => result.current.cancelSave());
        act(() => result.current.requestSave());
        await waitFor(() => expect(result.current.error).toBeNull());
    });

    it('saves the modules before the settings, and no setting once the modules are refused', async () => {
        const off = { ...cell, kind: 'excluded', unlock: null } as EditableCell;
        const { result } = renderHook(() => usePlanModuleCellDraft({ cell: off, plan: { ...plan, moduleKeys: ['posts'] }, onSavedAction: vi.fn() }), {
            wrapper,
        });
        act(() => result.current.handleIncludedChange(true));
        act(() => result.current.handleLimitValueChange('maxVendors', '2'));
        act(() => result.current.requestSave());

        apiPatch.mockClear();
        apiPut.mockClear();
        apiPut.mockRejectedValueOnce(new Error('refused'));
        await act(async () => {
            await result.current.confirmSave();
        });
        expect(apiPatch).not.toHaveBeenCalled();

        await act(async () => {
            await result.current.confirmSave();
        });
        expect(apiPut).toHaveBeenLastCalledWith('/api/admin/plan-tiers/p1/modules', { moduleKeys: ['posts', 'vendors'] });
        expect(apiPatch.mock.calls.map(([path]) => path)).toEqual(['/api/admin/plan-tiers/p1/modules/vendors']);
        expect(apiPatch.mock.invocationCallOrder[0]).toBeGreaterThan(apiPut.mock.invocationCallOrder[1]);
    });

    it('can switch the module back off after its settings were refused', async () => {
        const off = { ...cell, kind: 'excluded', unlock: null } as EditableCell;
        const planWith = (moduleKeys: string[]) => ({ ...plan, moduleKeys }) as PlanTierResponseDto;
        const { result, rerender } = renderHook(({ live }) => usePlanModuleCellDraft({ cell: off, plan: live, onSavedAction: vi.fn() }), {
            wrapper,
            initialProps: { live: planWith(['posts']) },
        });
        act(() => result.current.handleIncludedChange(true));
        act(() => result.current.handleLimitValueChange('maxVendors', '2'));
        act(() => result.current.requestSave());
        apiPatch.mockRejectedValueOnce(new Error('refused'));
        await act(async () => {
            await result.current.confirmSave();
        });
        rerender({ live: planWith(['posts', 'vendors']) });

        act(() => result.current.cancelSave());
        act(() => result.current.handleIncludedChange(false));
        act(() => result.current.handleLimitValueChange('maxVendors', '5'));
        expect(result.current.canSave).toBe(true);
        act(() => result.current.requestSave());
        apiPut.mockClear();
        await act(async () => {
            await result.current.confirmSave();
        });
        expect(apiPut.mock.calls).toEqual([['/api/admin/plan-tiers/p1/modules', { moduleKeys: ['posts'] }]]);
    });
});

describe('usePlanModuleCellDraft putting Posts on a plan', () => {
    const posts = { planId: 'p1', moduleKey: 'posts', kind: 'excluded', config: {}, seedConfig: {} } as EditableCell;

    function openPosts(maxMembers: number | null, open: EditableCell = posts, moduleKeys = ['wishbook']) {
        const wishes = { id: 'p1', name: 'Plus', moduleKeys, maxMembers } as PlanTierResponseDto;
        return renderHook(() => usePlanModuleCellDraft({ cell: open, plan: wishes, onSavedAction: vi.fn() }), { wrapper }).result;
    }

    it('asks for a member limit, and holds the save back until there is one', () => {
        const result = openPosts(null);
        expect(result.current.members).toBeNull();

        act(() => result.current.handleIncludedChange(true));
        expect(result.current.members).toEqual({ limited: null, amount: '' });
        expect(result.current.canSave).toBe(false);

        act(() => result.current.handleMembersChange({ limited: true, amount: '' }));
        expect(result.current.canSave).toBe(false);
        act(() => result.current.handleMembersChange({ limited: true, amount: '80' }));
        expect(result.current.canSave).toBe(true);
        act(() => result.current.handleMembersChange({ limited: false, amount: '80' }));
        expect(result.current.canSave).toBe(true);

        act(() => result.current.handleIncludedChange(false));
        expect(result.current.members).toBeNull();
        expect(result.current.canSave).toBe(false);
    });

    it('shows the number a plan without Posts still has, so it never becomes a limit unseen', () => {
        const numbered = openPosts(80);
        act(() => numbered.current.handleIncludedChange(true));
        expect(numbered.current.members).toEqual({ limited: true, amount: '80' });
        expect(numbered.current.canSave).toBe(true);
        act(() => numbered.current.requestSave());
        expect(numbered.current.pending?.maxMembers).toBe(80);

        // Nobody could join a plan for 0 members, so that one is asked afresh.
        const none = openPosts(0);
        act(() => none.current.handleIncludedChange(true));
        expect(none.current.members).toEqual({ limited: null, amount: '' });
        expect(none.current.canSave).toBe(false);
    });

    it('takes the old number off a plan for Unlimited, and sends nothing for the same number', async () => {
        const result = openPosts(80);
        act(() => result.current.handleIncludedChange(true));
        act(() => result.current.requestSave());
        apiPatch.mockClear();
        apiPut.mockClear();
        await act(async () => {
            await result.current.confirmSave();
        });
        expect(apiPatch).not.toHaveBeenCalled();
        expect(apiPut).toHaveBeenCalledTimes(1);

        act(() => result.current.handleMembersChange({ limited: false, amount: '80' }));
        act(() => result.current.requestSave());
        expect(result.current.pending?.maxMembers).toBeNull();
        expect(result.current.pending?.planAfter.maxMembers).toBeNull();
        await act(async () => {
            await result.current.confirmSave();
        });
        expect(apiPatch.mock.calls).toEqual([['/api/admin/plan-tiers/p1', { clearMaxMembers: true }]]);
    });

    it('still asks after the number was saved but the modules were refused', async () => {
        const planWith = (maxMembers: number | null) => ({ id: 'p1', name: 'Plus', moduleKeys: ['wishbook'], maxMembers }) as PlanTierResponseDto;
        const { result, rerender } = renderHook(({ live }) => usePlanModuleCellDraft({ cell: posts, plan: live, onSavedAction: vi.fn() }), {
            wrapper,
            initialProps: { live: planWith(null) },
        });
        act(() => result.current.handleIncludedChange(true));
        act(() => result.current.handleMembersChange({ limited: true, amount: '80' }));
        act(() => result.current.requestSave());
        apiPut.mockRejectedValueOnce(new Error('refused'));
        await act(async () => {
            await result.current.confirmSave();
        });
        rerender({ live: planWith(80) });
        act(() => result.current.cancelSave());

        expect(result.current.members).toEqual({ limited: true, amount: '80' });
        act(() => result.current.handleMembersChange({ limited: true, amount: '90' }));
        act(() => result.current.requestSave());
        expect(result.current.pending?.maxMembers).toBe(90);
    });

    it('asks nothing of a plan that has Posts already', () => {
        const unlimited = openPosts(null, { ...posts, kind: 'included' } as EditableCell, ['posts']);
        expect(unlimited.current.members).toBeNull();
    });

    it('sends the number first, then the modules', async () => {
        const result = openPosts(null);
        act(() => result.current.handleIncludedChange(true));
        act(() => result.current.handleMembersChange({ limited: true, amount: '80' }));
        act(() => result.current.requestSave());
        expect(result.current.pending?.planAfter.maxMembers).toBe(80);

        apiPatch.mockClear();
        apiPut.mockClear();
        await act(async () => {
            await result.current.confirmSave();
        });
        expect(apiPatch.mock.calls).toEqual([['/api/admin/plan-tiers/p1', { maxMembers: 80 }]]);
        expect(apiPut.mock.calls).toEqual([['/api/admin/plan-tiers/p1/modules', { moduleKeys: ['wishbook', 'posts'] }]]);
        expect(apiPatch.mock.invocationCallOrder[0]).toBeLessThan(apiPut.mock.invocationCallOrder[0]);
    });

    it('sends no member limit for Unlimited', async () => {
        const result = openPosts(null);
        act(() => result.current.handleIncludedChange(true));
        act(() => result.current.handleMembersChange({ limited: false, amount: '' }));
        act(() => result.current.requestSave());

        apiPatch.mockClear();
        apiPut.mockClear();
        await act(async () => {
            await result.current.confirmSave();
        });
        expect(apiPatch).not.toHaveBeenCalled();
        expect(apiPut).toHaveBeenCalledTimes(1);
    });
});

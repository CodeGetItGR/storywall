import { act, renderHook } from '@testing-library/react';
import type React from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { usePlanCreateDurations } from '@/hooks/usePlanCreateDurations';

const createOption = vi.hoisted(() => vi.fn());
const updateOption = vi.hoisted(() => vi.fn());

vi.mock('@/hooks/useAdminCoverageOptions', () => ({
    useCreateCoverageOption: () => ({ mutateAsync: createOption, isPending: false, error: null, reset: vi.fn() }),
    useUpdateCoverageOption: () => ({ mutateAsync: updateOption, isPending: false, error: null, reset: vi.fn() }),
}));

type Durations = { current: ReturnType<typeof usePlanCreateDurations> };

function type(durations: Durations, index: number, field: 'months' | 'price', value: string) {
    const { rowId } = durations.current.rows[index];
    act(() => durations.current.updateRow({ currentTarget: { dataset: { rowId, field }, value } } as unknown as React.ChangeEvent<HTMLInputElement>));
}

// Two lengths typed in: 6 months for 49 and 12 months for 79.
function twoLengths(): Durations {
    const { result } = renderHook(() => usePlanCreateDurations());
    act(() => result.current.addRow());
    type(result, 0, 'months', '6');
    type(result, 0, 'price', '49');
    type(result, 1, 'months', '12');
    type(result, 1, 'price', '79');
    return result;
}

beforeEach(() => {
    createOption.mockReset().mockImplementation(async ({ option }) => ({ id: `length-${option.months}`, ...option }));
    updateOption.mockReset().mockImplementation(async ({ optionId, patch }) => ({ id: optionId, ...patch }));
});

describe('usePlanCreateDurations', () => {
    it('makes every length, in the order typed', async () => {
        const durations = twoLengths();
        await act(() => durations.current.saveAll('plan-1'));
        expect(createOption.mock.calls.map(([call]) => call)).toEqual([
            { planTierId: 'plan-1', option: { kind: 'INITIAL', months: 6, priceAmountMinor: 4_900, sortOrder: 0 } },
            { planTierId: 'plan-1', option: { kind: 'INITIAL', months: 12, priceAmountMinor: 7_900, sortOrder: 1 } },
        ]);
    });

    it('makes only what is missing after a failure', async () => {
        const durations = twoLengths();
        createOption.mockImplementationOnce(async ({ option }) => ({ id: 'length-6', ...option })).mockRejectedValueOnce(new Error('refused'));
        await act(async () => {
            await expect(durations.current.saveAll('plan-1')).rejects.toThrow('refused');
        });
        expect(durations.current.rows.map((row) => row.isCreated)).toEqual([true, false]);

        createOption.mockClear();
        await act(() => durations.current.saveAll('plan-1'));
        expect(createOption.mock.calls.map(([call]) => call.option.months)).toEqual([12]);
        expect(updateOption).not.toHaveBeenCalled();
    });

    it('sends a new price for a length it has made, once', async () => {
        const durations = twoLengths();
        await act(() => durations.current.saveAll('plan-1'));
        createOption.mockClear();

        type(durations, 0, 'price', '59');
        await act(() => durations.current.saveAll('plan-1'));
        await act(() => durations.current.saveAll('plan-1'));
        expect(createOption).not.toHaveBeenCalled();
        expect(updateOption.mock.calls.map(([call]) => call)).toEqual([
            { planTierId: 'plan-1', optionId: 'length-6', patch: { priceAmountMinor: 5_900 } },
        ]);
    });

    it('starts over after a reset', async () => {
        const durations = twoLengths();
        await act(() => durations.current.saveAll('plan-1'));
        act(() => durations.current.reset());
        expect(durations.current.rows).toMatchObject([{ months: '', price: '', isCreated: false }]);
    });
});

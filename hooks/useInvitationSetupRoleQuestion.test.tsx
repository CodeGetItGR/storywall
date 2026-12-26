import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { storyEvent, storyHostMember, storyModules } from '@/.storybook/fixtures';
import { useInvitationSetupRoleQuestion } from '@/hooks/useInvitationSetupRoleQuestion';
import { ApiError } from '@/lib/api/client';
import { ERROR_CODES } from '@/lib/api/errors';
import type { MemberRoleOptionsDto } from '@/lib/api/types';

const mocks = vi.hoisted(() => ({ get: vi.fn(), member: null as object | null }));

vi.mock('@/lib/api/client', async (importOriginal) => {
    const actual = await importOriginal<typeof import('@/lib/api/client')>();
    return { ...actual, api: { ...actual.api, get: mocks.get } };
});
vi.mock('@/hooks/useAuth', () => ({ useAuth: () => ({ isAuthenticated: true }) }));
vi.mock('@/providers/EventProvider', () => ({ useActiveMember: () => mocks.member }));

const EVENT = storyEvent({ modules: storyModules(['save_my_date', 'member_roles']) });
const FRIEND = { roleKey: 'FRIEND', label: { en: 'Friend', el: 'Φίλος' }, emoji: null, maxHolders: null, holders: 0, available: true };

function setup(event = EVENT) {
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const wrapper = ({ children }: { children: ReactNode }) => <QueryClientProvider client={client}>{children}</QueryClientProvider>;
    return renderHook(() => useInvitationSetupRoleQuestion(event), { wrapper }).result;
}

async function answered(options: MemberRoleOptionsDto) {
    mocks.get.mockResolvedValue(options);
    const result = setup();
    expect(result.current.isLoading).toBe(true);
    await waitFor(() => expect(result.current.isLoading).toBe(false));
    return result.current.role;
}

beforeEach(() => {
    mocks.get.mockReset();
    mocks.member = storyHostMember;
});

describe('useInvitationSetupRoleQuestion', () => {
    it('asks when there is a role to pick, or the host can write their own', async () => {
        const roles = { allowCustom: false, customLocked: false, roles: [FRIEND] };
        expect(await answered(roles)).toMatchObject({ member: storyHostMember, options: roles });
        expect(await answered({ allowCustom: true, customLocked: false, roles: [] })).not.toBeNull();
    });

    it.each([
        ['there is nothing to pick', { allowCustom: false, customLocked: false, roles: [] }],
        ['own words are all there is and they are locked', { allowCustom: true, customLocked: true, roles: [] }],
    ])("doesn't ask when %s", async (_name, options) => {
        expect(await answered(options)).toBeNull();
    });

    it("still asks when the roles couldn't be loaded, but not on an event without them", async () => {
        mocks.get.mockRejectedValue(new ApiError(500, {}));
        const failed = setup();
        await waitFor(() => expect(failed.current.role).toMatchObject({ options: null }));
        mocks.get.mockRejectedValue(new ApiError(409, { errorCode: ERROR_CODES.MODULE_NOT_AVAILABLE }));
        const off = setup();
        await waitFor(() => expect(off.current).toEqual({ isLoading: false, role: null }));
    });

    it('keeps asking while it tries again', async () => {
        mocks.get.mockRejectedValueOnce(new ApiError(500, {}));
        const result = setup();
        await waitFor(() => expect(result.current).toMatchObject({ isLoading: false, role: { options: null, isLoading: false } }));
        const roles = { allowCustom: false, customLocked: false, roles: [FRIEND] };
        let answer!: (value: typeof roles) => void;
        mocks.get.mockReturnValueOnce(new Promise((resolve) => (answer = resolve)));
        act(() => result.current.role?.reload());
        await waitFor(() => expect(result.current.role).toMatchObject({ options: null, isLoading: true }));
        act(() => answer(roles));
        await waitFor(() => expect(result.current.role).toMatchObject({ options: roles, isLoading: false }));
    });

    it("doesn't look for roles where the host can't set one", () => {
        mocks.member = { ...storyHostMember, isFeatured: true };
        expect(setup().current).toEqual({ isLoading: false, role: null });
        mocks.member = storyHostMember;
        expect(setup(storyEvent({ modules: storyModules(['save_my_date']) })).current).toEqual({ isLoading: false, role: null });
        expect(mocks.get).not.toHaveBeenCalled();
    });
});

import { act, cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { ScheduleScreen } from '@/components/schedule/ScheduleScreen';
import { getScheduleSuggestions, type ScheduleRowDefinition } from '@/lib/sessionManagement';

const can = vi.hoisted(() => ({
    edit: false,
    limitEnabled: [] as boolean[],
    modules: ['schedule'],
    draft: null as null | { isAvailableForSetup?: boolean },
}));
const captured = vi.hoisted(() => ({
    onCreateManagedSession: null as null | ((definition: ScheduleRowDefinition) => void),
    sheets: [] as { open: boolean; prefillTitle?: string; secondaryPrefillTitle?: string }[],
}));
vi.mock('@/hooks/useCanEditSchedule', () => ({ useCanEditSchedule: () => can.edit }));
vi.mock('next-intl', () => ({ useTranslations: () => (key: string) => key, useLocale: () => 'en' }));
vi.mock('next/navigation', () => ({ useSearchParams: () => new URLSearchParams({ section: 'schedule' }) }));
vi.mock('@/components/routing/EventRouteGate', () => ({
    useEventRouteContext: () => ({
        isHost: false,
        eventId: 'e1',
        activeEvent: {
            id: 'e1',
            status: can.draft ? 'DRAFT' : 'ACTIVE',
            eventType: 'WEDDING',
            modules: can.modules.map((moduleKey) => ({ moduleKey, isAvailable: !can.draft, ...can.draft })),
            schedule: { startAt: null },
        },
    }),
}));
vi.mock('@/hooks/useApiErrorMessage', () => ({ useApiErrorMessage: () => () => 'failed' }));
vi.mock('@/hooks/useModuleCopy', () => ({ useActiveModuleCopy: () => ({ name: 'Schedule', description: '' }) }));
vi.mock('@/hooks/useEventSessions', () => ({
    useEventSessions: () => ({ data: [{ id: 's1', title: 'Ceremony' }], isLoading: false }),
    useCreateEventSession: () => ({ isPending: false, mutateAsync: vi.fn() }),
    useUpdateEventSession: () => ({ isPending: false, mutateAsync: vi.fn() }),
    useDeleteEventSession: () => ({ isPending: false, mutateAsync: vi.fn() }),
}));
vi.mock('@/hooks/useScheduleSessionLimit', () => ({
    useScheduleSessionLimit: (_: string, enabled: boolean) => {
        can.limitEnabled.push(enabled);
        return { atSessionLimit: false, sessionLimitMessage: undefined };
    },
}));
vi.mock('@/lib/createEventCatalog', () => ({ getCreateEventCatalogEntry: () => undefined }));
vi.mock('@/lib/datetime', () => ({ toDatetimeLocalValue: () => '' }));
vi.mock('@/components/schedule/ScheduleSkeletons', () => ({ SchedulePageSkeleton: () => null }));
vi.mock('@/components/tools/ModulePageShell', () => ({ ModulePageShell: ({ children }: { children: React.ReactNode }) => <div>{children}</div> }));
vi.mock('@/components/tools/ModuleNotice', () => ({ ModuleNotice: ({ children }: { children: React.ReactNode }) => <p>{children}</p> }));
vi.mock('@/components/ui/ConfirmActionModal', () => ({ ConfirmActionModal: () => null }));
vi.mock('@/components/schedule/ScheduleEditSessionsTable', () => ({
    ScheduleEditSessionsTable: (props: { onCreateManagedSession: (definition: ScheduleRowDefinition) => void }) => {
        captured.onCreateManagedSession = props.onCreateManagedSession;
        return <p>edit table</p>;
    },
}));
vi.mock('@/app/(main)/(app)/(event)/events/[eventId]/tools/schedule/components/ScheduleSessionsList', () => ({
    ScheduleSessionsList: () => <p>public list</p>,
}));
vi.mock('@/app/(main)/(app)/(event)/events/[eventId]/tools/schedule/components/ScheduleEditorSheet', () => ({
    ScheduleEditorSheet: (props: { open: boolean; prefillTitle?: string; secondaryPrefillTitle?: string }) => {
        captured.sheets.push(props);
        return null;
    },
}));
vi.mock('@/app/(main)/(app)/(event)/events/[eventId]/tools/schedule/components/ScheduleEmptyState', () => ({ ScheduleEmptyState: () => null }));

afterEach(() => {
    cleanup();
    can.limitEnabled = [];
    can.modules = ['schedule'];
    can.draft = null;
    captured.sheets = [];
});

describe('ScheduleScreen on an unpaid event', () => {
    it("lets the invitation's host edit, with no read-only note", () => {
        can.edit = true;
        can.modules = ['save_my_date'];
        can.draft = { isAvailableForSetup: true };
        render(<ScheduleScreen />);
        expect(captured.sheets.length).toBeGreaterThan(0);
        expect(screen.queryByText('host.readOnly')).toBeNull();
    });

    it('stays read-only from an older server', () => {
        can.edit = true;
        can.modules = ['save_my_date'];
        can.draft = {};
        render(<ScheduleScreen />);
        expect(captured.sheets).toEqual([]);
    });
});

describe('ScheduleScreen for a planner', () => {
    it('shows the view toggle and the edit table, and leaves the host-only limit lookup off', () => {
        can.edit = true;
        render(<ScheduleScreen />);
        expect(screen.getByRole('button', { name: 'views.edit' })).toBeTruthy();
        expect(screen.getByText('edit table')).toBeTruthy();
        expect(can.limitEnabled.every((enabled) => enabled === false)).toBe(true);
    });

    it("opens the editor with a suggestion's title, as an ordinary item", () => {
        can.edit = true;
        render(<ScheduleScreen />);
        const [party] = getScheduleSuggestions('GRADUATION');
        act(() => captured.onCreateManagedSession?.(party));
        // next-intl is mocked to hand back the key.
        expect(captured.sheets.at(-1)).toMatchObject({
            open: true,
            prefillTitle: 'suggestedSessions.GRADUATION.title',
            secondaryPrefillTitle: undefined,
        });
    });

    it('keeps guests on the public list without a toggle, even with a section in the link', () => {
        can.edit = false;
        render(<ScheduleScreen />);
        expect(screen.queryByRole('button', { name: 'views.edit' })).toBeNull();
        expect(screen.queryByText('edit table')).toBeNull();
        expect(screen.getByText('public list')).toBeTruthy();
    });
});

describe('ScheduleScreen with Save my date and no Schedule module (KAN-328)', () => {
    it('lets the host edit the schedule the invitation shows', () => {
        can.edit = true;
        can.modules = ['save_my_date'];
        render(<ScheduleScreen />);
        expect(screen.getByText('edit table')).toBeTruthy();
        expect(screen.queryByText('moduleUnavailable')).toBeNull();
        expect(captured.sheets.length).toBeGreaterThan(0);
    });

    it('shows a guest no sessions, as before', () => {
        can.edit = false;
        can.modules = ['posts', 'save_my_date'];
        render(<ScheduleScreen />);
        expect(screen.queryByText('public list')).toBeNull();
    });
});

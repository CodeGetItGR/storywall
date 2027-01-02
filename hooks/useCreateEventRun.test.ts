import { act, renderHook } from '@testing-library/react';
import { StrictMode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { useCreateEventRun } from '@/hooks/useCreateEventRun';
import { rememberCreateEventCheckout } from '@/lib/createEventSteps';
import { type CreateEventWizardDraft, readCreateEventWizardDraft, writeCreateEventWizardDraft } from '@/lib/createEventWizardDraft';

const nav = vi.hoisted(() => ({ search: '', replace: vi.fn() }));
vi.mock('next/navigation', () => ({
    useRouter: () => nav,
    useSearchParams: () => new URLSearchParams(nav.search),
}));

beforeEach(() => vi.useFakeTimers());
afterEach(() => {
    vi.useRealTimers();
    window.history.replaceState(null, '', '/');
    window.localStorage.clear();
    window.sessionStorage.clear();
    nav.replace.mockReset();
});

describe('useCreateEventRun', () => {
    it('adds a run id after the mount, keeping the step and the linked type, plan and duration', () => {
        nav.search = 'step=details&type=baby-shower&product=ALL&plan=START&option=o3&code=SUMMER27';
        window.history.replaceState(null, '', `/events/new?${nav.search}`);

        renderHook(() => useCreateEventRun());
        // Not in the mount's own effect pass: the Next router's history wrapper isn't installed yet.
        expect(new URLSearchParams(window.location.search).get('run')).toBeNull();

        act(() => vi.runAllTimers());
        const params = new URLSearchParams(window.location.search);
        expect(params.get('step')).toBe('details');
        expect(params.get('type')).toBe('baby-shower');
        expect(params.get('product')).toBe('ALL');
        expect(params.get('plan')).toBe('START');
        expect(params.get('option')).toBe('o3');
        expect(params.get('code')).toBe('SUMMER27');
        expect(params.get('run')).toMatch(/\w+/);
    });

    it('drops a pending write when unmounted first, so a remount writes one run id', () => {
        nav.search = '';
        window.history.replaceState(null, '', '/events/new');
        const replaceState = vi.spyOn(window.history, 'replaceState');

        renderHook(() => useCreateEventRun()).unmount();
        renderHook(() => useCreateEventRun());
        act(() => vi.runAllTimers());

        expect(replaceState).toHaveBeenCalledTimes(1);
        replaceState.mockRestore();
    });

    it('in the wizard, adds the run to the current URL and keeps the page', () => {
        nav.search = 'create=1&type=baptism';
        window.history.replaceState(null, '', `/el?${nav.search}`);

        renderHook(() => useCreateEventRun('wizard'));
        act(() => vi.runAllTimers());

        const params = new URLSearchParams(window.location.search);
        expect(window.location.pathname).toBe('/el');
        expect(params.get('create')).toBe('1');
        expect(params.get('type')).toBe('baptism');
        expect(params.get('run')).toMatch(/\w+/);
    });

    it('opens the draft, never the page before the wizard, when its effect runs twice', () => {
        const back = vi.spyOn(window.history, 'back').mockImplementation(() => undefined);
        rememberCreateEventCheckout('r1', 'e1', { designed: true });
        nav.search = 'create=1&run=r1&step=overview';
        renderHook(() => useCreateEventRun('wizard'), { wrapper: StrictMode });
        expect(nav.replace).toHaveBeenCalledWith('/events/e1/feed');
        expect(back).not.toHaveBeenCalled();
        back.mockRestore();
    });

    it.each([
        ['manage after a run that went to checkout', {}, '/events/e1/manage?tab=overview&cancelled=true'],
        ['the invitation after a run that designs first', { designed: true }, '/events/e1/feed'],
    ])('opens %s', (_name, how, page) => {
        rememberCreateEventCheckout('r1', 'e1', how);
        nav.search = 'create=1&run=r1&step=overview';
        renderHook(() => useCreateEventRun('wizard'));
        expect(nav.replace).toHaveBeenCalledWith(page);
    });

    // Reloaded right after its event was created, before the answers were cleared.
    it('forgets the answers of a run that designs first, so the next wizard starts fresh', () => {
        rememberCreateEventCheckout('r1', 'e1', { designed: true });
        writeCreateEventWizardDraft({ run: 'r1', title: 'Our wedding', gift: {} } as CreateEventWizardDraft);
        nav.search = 'create=1&run=r1&step=overview';
        renderHook(() => useCreateEventRun('wizard'));
        expect(readCreateEventWizardDraft()).toBeNull();
    });

    it("keeps another run's answers", () => {
        rememberCreateEventCheckout('r1', 'e1', { designed: true });
        writeCreateEventWizardDraft({ run: 'r2', title: 'Next', gift: {} } as CreateEventWizardDraft);
        nav.search = 'create=1&run=r1&step=overview';
        renderHook(() => useCreateEventRun('wizard'));
        expect(readCreateEventWizardDraft()?.run).toBe('r2');
    });

    it('in the wizard, resumes the saved run', () => {
        writeCreateEventWizardDraft({
            run: 'saved1', step: 'details', eventType: 'WEDDING', planCode: '', durationPicks: {}, title: 'Our wedding', startAt: '',
            timezone: '', locationName: '', locationAddress: '', mapsUrl: '', themePresetId: null, saveMyDateThemeSlug: null,
            gift: { isGift: false, details: { recipientLabel: '', giverDisplayName: '', recipientEmail: '' } }, checkoutCode: '',
        });
        nav.search = 'create=1';
        window.history.replaceState(null, '', '/?create=1');

        renderHook(() => useCreateEventRun('wizard'));
        act(() => vi.runAllTimers());

        expect(new URLSearchParams(window.location.search).get('run')).toBe('saved1');
    });
});

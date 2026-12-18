import { act, renderHook } from '@testing-library/react';
import type React from 'react';
import { describe, expect, it, vi } from 'vitest';

import { storyEvent } from '@/.storybook/fixtures';
import { useSettingsScheduleForm } from '@/hooks/useSettingsScheduleForm';

const save = vi.hoisted(() => vi.fn());
vi.mock('next-intl', () => ({ useTranslations: () => (key: string) => key, useLocale: () => 'en' }));
vi.mock('@/hooks/useAppConfig', () => ({ useAppConfig: () => ({ data: undefined }) }));
vi.mock('@/hooks/useSettingsPartSave', () => ({ useSettingsPartSave: () => ({ save, isSaving: false, errorMessage: null }) }));

const submit = { preventDefault: () => {} } as React.SubmitEvent<HTMLFormElement>;

function noDateEvent(timezone: string | null) {
    const event = storyEvent();
    return { ...event, schedule: { ...event.schedule, startAt: null, endAt: null, coverageEndsAt: null, projectedCoverage: null, timezone } };
}

// KAN-328: a Save my date event is created without a date, so it has no time zone either.
describe('useSettingsScheduleForm', () => {
    it("sends the host's time zone with an event's first date", () => {
        save.mockClear();
        const { result } = renderHook(() => useSettingsScheduleForm({ event: noDateEvent(null), onSaved: () => {} }));
        act(() => result.current.handleStartAtChange('2099-06-12T18:00'));
        act(() => result.current.handleEndAtChange('2099-06-13T02:00'));
        act(() => result.current.handleSubmit(submit));
        expect(save).toHaveBeenCalledWith(expect.objectContaining({ timezone: Intl.DateTimeFormat().resolvedOptions().timeZone }));
    });

    it('keeps the time zone an event already has', () => {
        save.mockClear();
        const { result } = renderHook(() => useSettingsScheduleForm({ event: noDateEvent('Europe/Athens'), onSaved: () => {} }));
        act(() => result.current.handleStartAtChange('2099-06-12T18:00'));
        act(() => result.current.handleEndAtChange('2099-06-13T02:00'));
        act(() => result.current.handleSubmit(submit));
        expect(save).toHaveBeenCalledWith(expect.not.objectContaining({ timezone: expect.anything() }));
    });
});

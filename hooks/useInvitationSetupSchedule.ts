'use client';

import { useLocale, useTranslations } from 'next-intl';

import { useAppConfig } from '@/hooks/useAppConfig';
import type { EventDetailResponseDto } from '@/lib/api/types';
import {
    formatDate,
    getScheduleDatetimeLocalBounds,
    isDatetimeLocalAfter,
    isDatetimeLocalBefore,
    joinDatetimeLocalValue,
    splitDatetimeLocalValue,
    toDatetimeLocalValue,
} from '@/lib/datetime';
import { getLatestStartAt } from '@/lib/eventCoverage';
import { hasStarted, missingDatePart, type SetupEventValues } from '@/lib/invitationSetup/eventValues';

// The dates the event can take, checked as its settings check them (useSettingsScheduleForm). problem: why the typed
// start can't be saved; locked: the event began, so its start can't change. The end isn't a limit: it moves along.
export function useInvitationSetupSchedule(event: Pick<EventDetailResponseDto, 'schedule'>, { date, time }: Pick<SetupEventValues, 'date' | 'time'>) {
    const t = useTranslations('ManagePage.settings');
    const locale = useLocale();
    const { data: appConfig } = useAppConfig();
    const { coverageEndsAt, projectedCoverage, startAt } = event.schedule;
    const latestStartAt = getLatestStartAt(coverageEndsAt ?? projectedCoverage?.coverageEndsAt, appConfig?.coverage.minDaysAfterStart);
    const { startAtMin, startAtMax } = getScheduleDatetimeLocalBounds({ latestStartAt });
    const typed = missingDatePart({ date, time }) ? '' : joinDatetimeLocalValue(date, time);
    const locked = hasStarted(event);
    const changed = !locked && typed !== '' && typed !== toDatetimeLocalValue(startAt);
    const problem = !changed
        ? null
        : isDatetimeLocalBefore(typed, startAtMin)
          ? t('validation.startInPast')
          : latestStartAt && isDatetimeLocalAfter(typed, startAtMax)
            ? t('validation.startTooFarAhead', { date: formatDate(locale, latestStartAt, { dateStyle: 'medium' }) })
            : null;

    return {
        locked,
        lockedText: locked ? t('startLocked') : null,
        problem,
        today: splitDatetimeLocalValue(startAtMin).date,
        lastDay: startAtMax ? splitDatetimeLocalValue(startAtMax).date : undefined,
        missing: missingDatePart({ date, time }),
    };
}

export type InvitationSetupSchedule = ReturnType<typeof useInvitationSetupSchedule>;

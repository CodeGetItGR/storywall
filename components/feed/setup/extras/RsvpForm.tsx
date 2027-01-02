'use client';

import { useTranslations } from 'next-intl';

import { SetupField } from '@/components/feed/setup/SetupFields';
import type { SetupFormProps } from '@/lib/invitationSetup/forms';

// The last day to reply.
export function SetupRsvpForm({ wizard }: SetupFormProps) {
    const t = useTranslations('ManagePage.rsvpStats');
    const { draft, schedule } = wizard;
    const { deadline, setDeadline, values } = draft;
    // A day already gone stays valid, so the form can be left as it is.
    const min = deadline && deadline < schedule.today ? undefined : schedule.today;

    return <SetupField type="date" label={t('deadlineField')} value={deadline} onChange={setDeadline} min={min} max={values.date || undefined} />;
}

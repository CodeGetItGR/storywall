'use client';

import { useTranslations } from 'next-intl';
import { useCallback } from 'react';

import { SetupField } from '@/components/feed/setup/SetupFields';
import { EVENT_TITLE_MAX } from '@/lib/invitation/invitationEvent';
import { isCouple } from '@/lib/invitationSetup/config';
import type { SetupFormProps } from '@/lib/invitationSetup/forms';
import { COVER_TITLE } from '@/lib/invitationSetup/stage';

// The couple's names, in the order they go on the invitation; on any other event, its own name.
export function NamesStep({ wizard }: SetupFormProps) {
    const t = useTranslations('InvitationEditor.sectionSettings');
    const { values, change, context } = wizard.draft;
    const [first, second] = values.names;
    const setFirst = useCallback((name: string) => change({ names: [name, second] }), [change, second]);
    const setSecond = useCallback((name: string) => change({ names: [first, name] }), [change, first]);

    if (!isCouple(context.eventType))
        return <SetupField label={t('name')} part={COVER_TITLE} value={first} onChange={setFirst} maxLength={EVENT_TITLE_MAX} />;

    return (
        <div className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-end gap-2.5">
            <SetupField label={t('name')} part={COVER_TITLE} value={first} onChange={setFirst} maxLength={90} />
            <span aria-hidden="true" className="pb-3.5 font-editorial text-[25px] leading-none text-[#b45f4c]">
                &amp;
            </span>
            <SetupField label={t('name')} part={COVER_TITLE} value={second} onChange={setSecond} maxLength={90} />
        </div>
    );
}

'use client';

import { useTranslations } from 'next-intl';

import { CREATE_EVENT_WIZARD_HEADING_ID } from '@/components/event/create/wizard/createEventWizardIds';
import { LoadingState } from '@/components/ui/LoadingState';
import { useCreateEventTrialContext } from '@/providers/createEvent/CreateEventTrialContext';

// The design being published moves to the account that just signed in.
export function AccountClaim({ failed, retry }: { failed: boolean; retry: () => void }) {
    const texts = useCreateEventTrialContext()?.texts;
    const tCommon = useTranslations('Common');

    if (!failed) return <LoadingState label={<span id={CREATE_EVENT_WIZARD_HEADING_ID}>{tCommon('loading')}</span>} className="p-6" />;
    return (
        <div role="alert" className="flex flex-col items-center gap-3 p-6 text-center">
            <p id={CREATE_EVENT_WIZARD_HEADING_ID} className="text-sm text-ink">
                {texts?.failed}
            </p>
            <button type="button" onClick={retry} className="min-h-11 px-4 text-sm font-bold text-ink underline underline-offset-3 focus-ring">
                {texts?.retry}
            </button>
        </div>
    );
}

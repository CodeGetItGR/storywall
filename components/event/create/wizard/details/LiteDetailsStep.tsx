'use client';

import { useTranslations } from 'next-intl';

import { EventDetailsStep } from '@/components/event/create/EventDetailsStep';
import { CREATE_EVENT_WIZARD_HEADING_ID } from '@/components/event/create/wizard/createEventWizardIds';
import { DetailsTimeZone } from '@/components/event/create/wizard/details/DetailsTimeZone';
import { LitePlanArt } from '@/components/event/create/wizard/details/LitePlanArt';
import { useCreateEventWizardDetails } from '@/hooks/useCreateEventWizardDetails';
import { useLiteDetailsStep } from '@/hooks/useLiteDetailsStep';

// The details of a plan that takes no guests: the plan as guests meet it, then the title, date, place and gift.
export function LiteDetailsStep() {
    const t = useTranslations('CreateEventPage.wizard.details');
    const { art } = useLiteDetailsStep();
    const { timeZone } = useCreateEventWizardDetails();

    return (
        <div className="flex flex-col gap-5">
            {/* Plan picture */}
            {art && <LitePlanArt kind={art.kind} eventType={art.eventType} title={art.title} alt={art.alt} />}

            {/* Heading */}
            <h1 id={CREATE_EVENT_WIZARD_HEADING_ID} className="font-editorial text-[26px] leading-[1.15] tracking-[-0.02em] text-ink">
                {t('heading')}
            </h1>

            {/* Fields */}
            <EventDetailsStep
                showScheduleHint={false}
                addressPlaceholder={t('addressPlaceholder')}
                timezoneField={<DetailsTimeZone {...timeZone} />}
            />
        </div>
    );
}

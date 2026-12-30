'use client';

import { useTranslations } from 'next-intl';

import { EventDetailsStep } from '@/components/event/create/EventDetailsStep';
import { EventGiftFields } from '@/components/event/create/EventGiftFields';
import { EventTitleField } from '@/components/event/create/EventTitleField';
import { CREATE_EVENT_WIZARD_HEADING_ID } from '@/components/event/create/wizard/createEventWizardIds';
import { DetailsTimeZone } from '@/components/event/create/wizard/details/DetailsTimeZone';
import { LitePlanArt } from '@/components/event/create/wizard/details/LitePlanArt';
import { useCreateEventWizardDetails } from '@/hooks/useCreateEventWizardDetails';
import { useLiteDetailsStep } from '@/hooks/useLiteDetailsStep';
import { useCreateEventForm } from '@/providers/createEvent/CreateEventFormContext';

// The details of a plan that asks for no place: the plan as guests meet it, then the title, the date when the plan
// needs one, and the gift option.
export function LiteDetailsStep() {
    const t = useTranslations('CreateEventPage.wizard.details');
    const { asksDate } = useCreateEventForm();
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

            {asksDate ? (
                /* Title, date and gift */
                <EventDetailsStep showScheduleHint={false} timezoneField={<DetailsTimeZone {...timeZone} />} />
            ) : (
                <>
                    {/* Title */}
                    <div className="w-full">
                        <EventTitleField />
                    </div>

                    {/* Gift */}
                    <EventGiftFields />
                </>
            )}
        </div>
    );
}

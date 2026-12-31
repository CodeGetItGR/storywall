import { useTranslations } from 'next-intl';
import { useId } from 'react';

import { PlanExtraRow } from '@/components/event/create/wizard/plan/PlanExtraRow';
import { GuestSlider } from '@/components/plan/GuestSlider';
import type { PlanPicksView } from '@/hooks/useCreateEventPicks';

// The products to tick, each with its own price, and how many guests Social Feed is for.
export function PlanPicks({ picks, labelledBy }: { picks: PlanPicksView; labelledBy: string }) {
    const t = useTranslations('CreateEventPage.wizard.plan');
    const guestsId = useId();

    return (
        <>
            {/* Products */}
            <div role="group" aria-labelledby={labelledBy} className="flex flex-col gap-2">
                {picks.rows.map((row) => (
                    <PlanExtraRow key={row.id} row={row} onToggle={picks.onToggle} />
                ))}
            </div>

            {/* Guests */}
            {picks.stops.length > 1 && (
                <div className="flex flex-col gap-2">
                    <h2 id={guestsId} className="text-[17px] font-bold text-ink">
                        {t('heading')}
                    </h2>
                    <GuestSlider stops={picks.stops} value={picks.guests} labelledBy={guestsId} onChangeAction={picks.onGuests} />
                </div>
            )}
        </>
    );
}

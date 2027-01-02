import { type KeyboardEvent, useId } from 'react';

import { PlanExtraRow } from '@/components/event/create/wizard/plan/PlanExtraRow';
import { PlanExtrasTotal } from '@/components/event/create/wizard/plan/PlanExtrasTotal';
import { PlanSizeChips } from '@/components/event/create/wizard/plan/PlanSizeChips';
import type { PlanExtrasView } from '@/hooks/useCreateEventWizardPlanStep';
import type { PricedExtraId } from '@/lib/invitationExtras';

type PlanExtrasProps = {
    extras: PlanExtrasView;
    onToggle: (id: PricedExtraId) => void;
    onSelectSize: (planCode: string) => void;
    onSizeKeyDown: (event: KeyboardEvent<HTMLElement>) => void;
};

// The extras of the invitation that cost more, on its card: tick them, the guests Social Feed is for, and the total.
export function PlanExtras({ extras, onToggle, onSelectSize, onSizeKeyDown }: PlanExtrasProps) {
    const headingId = useId();
    const sizesId = useId();

    return (
        <>
            {/* Extras */}
            <div role="group" aria-labelledby={headingId} className="flex flex-col gap-2">
                <h2 id={headingId} className="text-[13px] font-semibold text-[#6f6257]">
                    {extras.heading}
                </h2>
                {extras.rows.map((row) => (
                    <PlanExtraRow key={row.id} row={row} onToggle={onToggle} />
                ))}
            </div>

            {/* Sizes */}
            {extras.chips.length > 0 && (
                <div className="flex flex-col gap-3">
                    {extras.sizesHeading && (
                        <h2 id={sizesId} className="text-[15px] font-bold text-ink">
                            {extras.sizesHeading}
                        </h2>
                    )}
                    <PlanSizeChips
                        chips={extras.chips}
                        labelledBy={extras.sizesHeading ? sizesId : undefined}
                        label={extras.sizesLabel ?? undefined}
                        onSelect={onSelectSize}
                        onKeyDown={onSizeKeyDown}
                    />
                </div>
            )}

            {/* Total */}
            <PlanExtrasTotal total={extras.total} />
        </>
    );
}

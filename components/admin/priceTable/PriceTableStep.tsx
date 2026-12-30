'use client';

import type { ReactNode } from 'react';

import { PriceTableError } from '@/components/admin/priceTable/PriceTableError';
import type { PriceTableText } from '@/hooks/usePriceTableText';
import { useStepFocus } from '@/hooks/useStepFocus';

// One step of a price table drawer: why the last request failed, then the fields or the review.
export function PriceTableStep({
    title,
    step,
    error,
    text,
    eventTypeName,
    children,
}: {
    title: string;
    // Changes with the step: the review, or null.
    step: unknown;
    error: unknown;
    text: PriceTableText;
    // Only where the error can be about several event types.
    eventTypeName?: (eventTypeKey: string) => string;
    children: ReactNode;
}) {
    const ref = useStepFocus(step, error);

    return (
        <div ref={ref} role="group" aria-label={title} tabIndex={-1} className="flex flex-col gap-5 outline-none">
            <PriceTableError error={error} text={text} eventTypeName={eventTypeName} />
            {children}
        </div>
    );
}

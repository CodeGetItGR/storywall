'use client';

import { LeaveModal } from '@/components/admin/eventTypes/LeaveModal';
import { PricesFields } from '@/components/admin/eventTypes/prices/PricesFields';
import { PricesPackages } from '@/components/admin/eventTypes/prices/PricesPackages';
import { PricesSaveBar } from '@/components/admin/eventTypes/prices/PricesSaveBar';
import { PriceStopsTable } from '@/components/admin/eventTypes/prices/PriceStopsTable';
import { usePricesTab } from '@/hooks/usePricesTab';
import type { PriceTableResponseDto } from '@/lib/api/types';

export function PricesTab({ table }: { table: PriceTableResponseDto }) {
    const tab = usePricesTab(table);

    return (
        <>
            <div className="grid overflow-hidden rounded-xl bg-card lg:grid-cols-[420px_minmax(0,1fr)]">
                {/* What each product costs */}
                <PricesFields tab={tab} />
                {/* What it makes of the packages */}
                <div className="min-w-0 border-t border-border bg-status-neutral-wash/60 px-6 py-5 lg:border-t-0 lg:border-l">
                    <PricesPackages tab={tab} />
                    <PriceStopsTable tab={tab} />
                </div>
            </div>
            {/* Save */}
            <PricesSaveBar tab={tab} />
            {/* Leaving with something typed */}
            <LeaveModal guard={tab.leaveGuard} />
        </>
    );
}

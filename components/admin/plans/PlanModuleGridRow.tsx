'use client';

import type { MouseEvent } from 'react';

import { PlanModuleGridCell } from '@/components/admin/plans/PlanModuleGridCell';
import type { PlanModuleGridRow as GridRow } from '@/lib/planModuleGrid';
import { cn } from '@/lib/utils';

export function PlanModuleGridRow({
    row,
    moduleName,
    failedPlanIds,
    readOnlyPlanIds,
    onCellClickAction,
}: {
    row: GridRow;
    moduleName: string;
    failedPlanIds: string[];
    readOnlyPlanIds: string[];
    onCellClickAction: (event: MouseEvent<HTMLButtonElement>) => void;
}) {
    const unsupported = row.applicability === 'UNSUPPORTED';

    return (
        <tr className={cn('border-b border-border last:border-b-0', unsupported && 'opacity-55')}>
            {/* Module */}
            <th scope="row" className="sticky left-0 z-10 bg-card px-3 py-2 text-left align-top text-[13px] font-semibold text-ink">
                {moduleName}
            </th>
            {/* Plan cells */}
            {row.cells.map((cell) => (
                <PlanModuleGridCell
                    key={cell.planId}
                    cell={cell}
                    failed={failedPlanIds.includes(cell.planId)}
                    readOnly={readOnlyPlanIds.includes(cell.planId)}
                    onClickAction={onCellClickAction}
                />
            ))}
        </tr>
    );
}

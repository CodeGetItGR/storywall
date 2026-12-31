import type { PlanExtrasTotalView } from '@/hooks/useCreateEventPlanExtras';

// What the invitation costs with what is ticked, read out as it changes.
export function PlanExtrasTotal({ total }: { total: PlanExtrasTotalView | null }) {
    return (
        <div role="status">
            {total && (
                <div className="flex items-end justify-between gap-3 border-t border-[#ece3da] pt-4 text-ink">
                    <span className="text-[17px] font-bold">{total.label}</span>
                    <span className="flex flex-col items-end gap-1">
                        <span className="font-editorial text-[32px] leading-none tracking-[-0.03em] text-[#c4472b]">{total.amount}</span>
                        {total.saving && <span className="text-sm font-bold">{total.saving}</span>}
                    </span>
                </div>
            )}
        </div>
    );
}

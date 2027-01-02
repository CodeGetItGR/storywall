import { useTranslations } from 'next-intl';

import type { PlanExtrasTotalView } from '@/hooks/useCreateEventPlanExtras';

// What everything ticked costs, read out as it changes: what buying it together takes off, and the total.
export function PlanExtrasTotal({ total }: { total: PlanExtrasTotalView | null }) {
    const tPricing = useTranslations('LandingPage.pricing');

    return (
        <div role="status">
            {total && (
                <div className="flex flex-col gap-3 border-t border-[#ece3da] pt-4 text-ink">
                    {/* Discount */}
                    {total.discount && (
                        <div className="flex justify-between gap-3 text-[15px]">
                            <span>{total.discount.label}</span>
                            <span className="font-bold tabular-nums">{total.discount.amount}</span>
                        </div>
                    )}
                    {/* Total */}
                    <div className="flex items-end justify-between gap-3">
                        <span className="text-[17px] font-bold">{total.label}</span>
                        <span className="flex flex-col items-end gap-1">
                            <span className="font-editorial text-[32px] leading-none tracking-[-0.03em] text-[#c4472b]">{total.amount}</span>
                            {total.listAmount && (
                                <s className="text-sm text-[#6f6257]">
                                    <span className="sr-only">{tPricing('listPrice')} </span>
                                    {total.listAmount}
                                </s>
                            )}
                            {total.saving && <span className="text-sm font-bold">{total.saving}</span>}
                        </span>
                    </div>
                </div>
            )}
        </div>
    );
}

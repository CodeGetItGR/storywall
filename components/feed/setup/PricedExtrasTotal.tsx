import type { PricedExtrasTotalView } from '@/hooks/usePricedExtras';

// What the invitation costs with the extras picked, read out as it changes.
export function PricedExtrasTotal({ total }: { total: PricedExtrasTotalView | null }) {
    return (
        <div role="status" className="text-[15px] text-ink">
            {total && (
                <div className="mt-3 flex flex-col gap-1.5 border-t border-black/8 pt-3">
                    {/* Discount */}
                    {total.discount && (
                        <p className="flex justify-between gap-3">
                            <span>{total.discount.label}</span>
                            <span className="tabular-nums">{total.discount.amount}</span>
                        </p>
                    )}
                    {/* Total */}
                    <p className="flex justify-between gap-3 font-semibold">
                        <span>{total.label}</span>
                        <span className="tabular-nums">{total.amount}</span>
                    </p>
                </div>
            )}
        </div>
    );
}

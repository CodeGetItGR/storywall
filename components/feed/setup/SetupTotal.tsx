import type { PricedExtrasTotalView } from '@/hooks/usePricedExtras';
import { cn } from '@/lib/utils';

// What the invitation costs with the extras picked and what that takes off, read out as it changes. Above the extras, so it
// stays while they scroll.
export function SetupTotal({ total, className }: { total: PricedExtrasTotalView | null; className?: string }) {
    return (
        <div role="status" className={cn('text-right text-sm whitespace-nowrap text-ink', className)}>
            {total && (
                <>
                    {/* Total */}
                    <p className="font-semibold lg:text-[17px]">
                        {total.label} <span className="tabular-nums">{total.amount}</span>
                    </p>
                    {/* Discount */}
                    {total.discount && (
                        <p className="text-ink-muted lg:mt-1 lg:text-[15px]">
                            {total.discount.label} <span className="tabular-nums">{total.discount.amount}</span>
                        </p>
                    )}
                </>
            )}
        </div>
    );
}

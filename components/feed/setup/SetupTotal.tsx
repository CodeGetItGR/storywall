import type { PricedExtrasTotalView } from '@/hooks/usePricedExtras';
import { cn } from '@/lib/utils';

// What the invitation costs with the extras picked and what that takes off, read out as it changes. It stays while the
// extras scroll: a tag over the sheet's top edge on a phone, where it takes no row of the sheet, and beside the title on a
// wide screen. The sheet is what it is placed against (SetupShell).
export function SetupTotal({ total, className }: { total: PricedExtrasTotalView | null; className?: string }) {
    return (
        <div
            role="status"
            className={cn(
                'text-sm text-ink max-lg:absolute max-lg:inset-x-3 max-lg:top-3 max-lg:flex max-lg:-translate-y-full max-lg:justify-center',
                className,
            )}
        >
            {total && (
                <div className="whitespace-nowrap max-lg:flex max-lg:min-h-8 max-lg:flex-wrap max-lg:items-center max-lg:justify-center max-lg:gap-x-2 max-lg:rounded-2xl max-lg:bg-white max-lg:px-3.5 max-lg:shadow-[0_2px_10px_rgba(0,0,0,0.16)] lg:text-right">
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
                </div>
            )}
        </div>
    );
}

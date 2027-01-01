import type { PricedExtrasTotalView } from '@/hooks/usePricedExtras';
import { cn } from '@/lib/utils';

// What the invitation costs with the extras picked, read out as it changes. Above the extras, so it stays while they scroll.
export function SetupTotal({ total, className }: { total: PricedExtrasTotalView | null; className?: string }) {
    return (
        <p role="status" className={cn('text-sm font-semibold whitespace-nowrap text-ink lg:text-[17px]', className)}>
            {total && (
                <>
                    {total.label} <span className="tabular-nums">{total.amount}</span>
                </>
            )}
        </p>
    );
}

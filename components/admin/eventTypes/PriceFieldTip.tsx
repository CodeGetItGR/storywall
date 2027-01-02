import type { PriceTip } from '@/lib/priceTips';
import { cn } from '@/lib/utils';

// Which numbers work, or what is wrong with this one.
export function PriceFieldTip({ id, tip, className }: { id: string; tip: PriceTip | null | undefined; className?: string }) {
    if (!tip) return null;

    return (
        <p id={id} className={cn('text-[13px] leading-5', tip.isError ? 'font-medium text-status-danger' : 'text-ink', className)}>
            {tip.text}
        </p>
    );
}

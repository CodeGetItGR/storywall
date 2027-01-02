import type { KeyboardEvent, MouseEvent } from 'react';

import type { PlanProductView } from '@/hooks/useCreateEventWizardPlanStep';
import { cn } from '@/lib/utils';

// What the host can buy for this event type, two in a row, each with its price. The picked one is dark.
export function PlanProducts({
    products,
    labelledBy,
    onSelect,
    onKeyDown,
}: {
    products: PlanProductView[];
    labelledBy: string;
    onSelect: (productId: string) => void;
    onKeyDown: (event: KeyboardEvent<HTMLElement>) => void;
}) {
    const tabStop = products.find((product) => product.selected)?.id ?? products[0]?.id;

    function handleClick(event: MouseEvent<HTMLButtonElement>) {
        const { radioId } = event.currentTarget.dataset;
        if (radioId) onSelect(radioId);
    }

    return (
        <div role="radiogroup" aria-labelledby={labelledBy} onKeyDown={onKeyDown} className="grid grid-cols-2 gap-2">
            {products.map((product) => (
                <button
                    key={product.id}
                    type="button"
                    role="radio"
                    aria-checked={product.selected}
                    tabIndex={product.id === tabStop ? 0 : -1}
                    data-radio-id={product.id}
                    onClick={handleClick}
                    className={cn(
                        'flex min-h-17 min-w-0 flex-col justify-between gap-1 rounded-[20px] border-[1.5px] px-4 py-3 text-left focus-ring transition-transform active:scale-[0.98] motion-reduce:active:scale-100',
                        // An odd one out takes the whole last row.
                        'last:odd:col-span-2',
                        product.selected ? 'border-ink bg-ink text-white' : 'border-[#e4d3c0] bg-white text-ink',
                    )}
                >
                    <span className="text-[15px] leading-tight font-bold">{product.name}</span>
                    {product.price && (
                        <span className={cn('text-[13px]', product.selected ? 'text-white/85' : 'text-[#6f6257]')}>{product.price}</span>
                    )}
                </button>
            ))}
        </div>
    );
}

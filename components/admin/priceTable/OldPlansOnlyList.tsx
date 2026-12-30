import type { OldPlansOnlyDto } from '@/lib/api/types';

// Codes or add-ons, each with the old plans it works on.
export function OldPlansOnlyList({
    items,
    onOpenAction,
}: {
    items: OldPlansOnlyDto[];
    // Left out where they are only named.
    onOpenAction?: (item: OldPlansOnlyDto) => void;
}) {
    return (
        <ul className="space-y-1 text-sm">
            {items.map((item) => (
                <li key={item.id} className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                    {onOpenAction ? <OpenItemButton item={item} onOpenAction={onOpenAction} /> : <ItemName item={item} />}
                    <span className="font-mono text-xs text-ink-muted">{item.planCodes.join(', ')}</span>
                </li>
            ))}
        </ul>
    );
}

function ItemName({ item }: { item: OldPlansOnlyDto }) {
    return (
        <span className="min-w-0 break-words text-ink">
            <span className="font-mono font-semibold">{item.code}</span>
            {item.name && <span className="ml-2">{item.name}</span>}
        </span>
    );
}

function OpenItemButton({ item, onOpenAction }: { item: OldPlansOnlyDto; onOpenAction: (item: OldPlansOnlyDto) => void }) {
    function handleClick() {
        onOpenAction(item);
    }

    return (
        <button
            type="button"
            onClick={handleClick}
            className="min-h-8 text-left underline decoration-line-strong underline-offset-4 hover:decoration-ink"
        >
            <ItemName item={item} />
        </button>
    );
}

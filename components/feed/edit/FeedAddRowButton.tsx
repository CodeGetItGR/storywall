'use client';

import Image from 'next/image';

type FeedAddRowButtonProps = { icon: string; name: string; onClick: () => void };

// A row in the feed's Add section sheet: its gradient icon and name. The button's label is the name, so the icon's alt
// isn't read twice.
export function FeedAddRowButton({ icon, name, onClick }: FeedAddRowButtonProps) {
    return (
        <button
            type="button"
            onClick={onClick}
            aria-label={name}
            className="flex min-h-12 flex-1 items-center gap-3 rounded-xl px-2 text-left text-[15px] text-ink hover:bg-surface-muted focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none"
        >
            <Image src={icon} alt={name} width={26} height={26} className="h-6.5 w-6.5 shrink-0" unoptimized />
            <span aria-hidden="true">{name}</span>
        </button>
    );
}

'use client';

import { CalendarDays } from 'lucide-react';
import { useLocale } from 'next-intl';

import { eventDateTile } from '@/lib/business';

// An event's day and short month on a soft tile; a calendar sign for an event without a date. Its date is read out
// through the row's own text, so the tile is decoration.
export function BusinessDateTile({ startAt }: { startAt: string | null }) {
    const locale = useLocale();
    const tile = eventDateTile(locale, startAt);

    return (
        <span aria-hidden="true" className="flex h-12 w-11 shrink-0 flex-col items-center justify-center rounded-xl bg-surface-muted">
            {tile ? (
                <>
                    <span className="text-base leading-none font-bold text-ink tabular-nums">{tile.day}</span>
                    <span className="mt-0.5 text-[10px] font-bold text-primary-dark uppercase">{tile.month}</span>
                </>
            ) : (
                <CalendarDays className="size-5 text-ink-muted" />
            )}
        </span>
    );
}

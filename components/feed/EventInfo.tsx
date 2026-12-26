import { Calendar, CalendarPlus, ChevronRight, MapPin } from 'lucide-react';
import { useLocale } from 'next-intl';
import type { ReactNode } from 'react';

import { AppLink } from '@/components/ui/AppLink';
import { formatDate } from '@/lib/datetime';
import { cn } from '@/lib/utils';

// The tap cue after a tappable item; hover alone wouldn't show on touch screens.
const chevron = <ChevronRight className="h-4 w-4 shrink-0 text-ink-muted" aria-hidden="true" />;

export function EventInfo({
    date,
    place,
    className,
    onDateClick,
    dateLabel,
    placeHref,
    middle,
}: {
    // Null while the event has no date.
    date: number | null;
    place: string;
    className?: string;
    // Opens "add to calendar"; without it the date is plain text.
    onDateClick?: () => void;
    dateLabel?: string;
    // The main session's location page; without it the place is plain text.
    placeHref?: string | null;
    // One round button centred between the date and the place (a Graduation event's top, KAN-306).
    middle?: ReactNode;
}) {
    const locale = useLocale();

    const formatted =
        date !== null &&
        formatDate(locale, date, {
            day: '2-digit',
            month: 'short',
            year: 'numeric',
        }).toUpperCase();

    if (!formatted && !place && !middle) return null;

    const DateIcon = onDateClick ? CalendarPlus : Calendar;
    const dateContent = (
        <>
            <DateIcon className="h-4 w-4 shrink-0" />
            <span className="alegreya-light text-[1rem] whitespace-nowrap">{formatted}</span>
            {onDateClick && chevron}
        </>
    );
    const placeContent = (
        <>
            <MapPin className="h-4 w-4 shrink-0" />
            <span className="truncate" title={place}>
                {place}
            </span>
            {placeHref && chevron}
        </>
    );

    return (
        <div
            className={cn(
                className,
                'on-page items-center gap-3',
                // With a middle button, equal side columns keep it centred, also without a date; the date never narrows, a
                // long place shortens.
                middle ? 'grid grid-cols-[minmax(max-content,1fr)_auto_minmax(0,1fr)]' : 'flex justify-between',
            )}
        >
            {/* Date */}
            {formatted &&
                (onDateClick ? (
                    <button
                        type="button"
                        onClick={onDateClick}
                        aria-label={dateLabel ? `${dateLabel}: ${formatted}` : undefined}
                        className="-mx-1 flex shrink-0 items-center gap-1 justify-self-start rounded-md px-1 py-1 focus-ring transition-opacity hover:opacity-70"
                    >
                        {dateContent}
                    </button>
                ) : (
                    <div className="flex shrink-0 items-center gap-1 justify-self-start">{dateContent}</div>
                ))}
            {/* Middle button, drawn above the next block so its shadow isn't cut */}
            {middle && (
                <div data-row-middle className="relative z-[1] col-start-2 flex justify-center">
                    {middle}
                </div>
            )}
            {/* Place */}
            {place &&
                (placeHref ? (
                    <AppLink
                        href={placeHref}
                        className="col-start-3 -mx-1 flex min-w-0 max-w-full items-center gap-1 justify-self-end rounded-md px-1 py-1 alegreya-light text-[1rem] focus-ring transition-opacity hover:opacity-70"
                    >
                        {placeContent}
                    </AppLink>
                ) : (
                    <div className="col-start-3 flex min-w-0 max-w-full items-center gap-1 justify-self-end alegreya-light text-[1rem]">{placeContent}</div>
                ))}
        </div>
    );
}

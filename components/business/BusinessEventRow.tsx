'use client';

import { ChevronRight } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';

import { BusinessDateTile } from '@/components/business/BusinessDateTile';
import { AppLink } from '@/components/ui/AppLink';
import type { BusinessEventDto, PartnerRole } from '@/lib/api/types';
import { formatDate } from '@/lib/datetime';
import { routes } from '@/lib/routes';
import { cn } from '@/lib/utils';

// One event the vendor worked: date tile, name, guests and, for partners, views. Their type there shows only when it
// differs from the business's own. Opens that event's vendor page while access lasts; once the host removed the vendor
// it stays in the list, marked "Access ended", without a link.
export function BusinessEventRow({ event, businessType }: { event: BusinessEventDto; businessType: PartnerRole | null }) {
    const t = useTranslations('BusinessPage.events');
    const tVendors = useTranslations('Vendors');
    const locale = useLocale();
    // The tile shows the date; it is read out here instead, ahead of the details.
    const date = event.startAt ? formatDate(locale, event.startAt, { dateStyle: 'medium' }) : null;
    const details = [
        event.vendorType !== businessType && tVendors(`types.${event.vendorType}`),
        t('rowGuests', { count: event.guests }),
        event.views !== undefined && t('rowViews', { count: event.views }),
        !event.open && t('ended'),
    ].filter(Boolean);
    const body = (
        <>
            {/* Date */}
            <BusinessDateTile startAt={event.startAt} />

            {/* Name and details */}
            <div className="min-w-0 flex-1">
                <p className="truncate text-[15px] font-semibold text-ink">{event.title}</p>
                <p className="text-[13px] leading-snug text-ink-muted">
                    {date && <span className="sr-only">{`${date} · `}</span>}
                    {details.join(' · ')}
                </p>
            </div>

            {/* Link marker */}
            {event.open && <ChevronRight className="size-4 shrink-0 text-ink-faint" aria-hidden="true" />}
        </>
    );
    const row = 'flex min-h-16 items-center gap-3.5 py-2';

    return (
        <li>
            {event.open ? (
                <AppLink href={routes.events.tools.vendorMe(event.eventId)} className={cn(row, 'rounded-2xl focus-ring')}>
                    {body}
                </AppLink>
            ) : (
                <div className={cn(row, 'opacity-60')}>{body}</div>
            )}
        </li>
    );
}

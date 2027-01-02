'use client';

import { useLocale, useTranslations } from 'next-intl';
import { useCallback } from 'react';

import type { GuestInquiryDto } from '@/lib/api/types';
import { formatInquiryDateLong } from '@/lib/inquiries';
import { cn } from '@/lib/utils';

// One inquiry: the date asked about in full (weekday and year), who asked, from which event, and the start of their
// message. New until the partner marks it done; done ones fade. Opens the inquiry's own sheet.
export function InquiryRow({ inquiry, onOpenAction }: { inquiry: GuestInquiryDto; onOpenAction: (id: string) => void }) {
    const t = useTranslations('BusinessPage.inquiries');
    const locale = useLocale();
    const handleClick = useCallback(() => onOpenAction(inquiry.id), [onOpenAction, inquiry.id]);
    const isNew = inquiry.status === 'NEW';

    return (
        <li>
            <button type="button" onClick={handleClick} className={cn('flex w-full flex-col py-3 text-left focus-ring', !isNew && 'opacity-55')}>
                {/* Date */}
                <span className="text-xs font-bold text-primary-dark">{formatInquiryDateLong(locale, inquiry.eventDate)}</span>

                {/* Guest and status */}
                <span className="flex items-center gap-2">
                    <span className="min-w-0 flex-1 truncate text-[15px] font-semibold text-ink">{inquiry.guestName}</span>
                    {isNew && <span className="shrink-0 rounded-full bg-primary px-2 py-0.5 text-[11px] font-bold text-white">{t('new')}</span>}
                </span>

                {/* Event */}
                <span className="truncate text-[13px] text-ink-muted">{inquiry.eventTitle}</span>

                {/* Message */}
                {inquiry.note && <span className="mt-1.5 line-clamp-2 text-sm break-words text-ink">{inquiry.note}</span>}
            </button>
        </li>
    );
}

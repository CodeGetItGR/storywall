'use client';

import { useId } from 'react';

import { useInvitationCalendar } from '@/hooks/useInvitationCalendar';
import type { InvitationLabels } from '@/lib/invitation/labels';

type CalendarPartProps = {
    // The moment it starts, with its time zone, so a guest abroad gets the hour it is there then.
    startAt: string;
    // What the calendar calls it.
    title: string;
    labels: InvitationLabels;
};

// The event in the guest's own calendar: three links and, for Apple's, a file. Each is a button of the design's.
export function CalendarPart({ startAt, title, labels }: CalendarPartProps) {
    const id = useId();
    const { links, downloadIcs } = useInvitationCalendar(startAt, title);
    if (!links) return null;
    const calendars = [
        { href: links.google, label: labels.googleCalendar },
        { href: links.outlook, label: labels.outlookCalendar },
        { href: links.yahoo, label: labels.yahooCalendar },
    ];
    return (
        <div role="group" aria-labelledby={id}>
            <p id={id} data-part="label" className="dz_label">
                {labels.addToCalendar}
            </p>
            {/* Calendars */}
            <div className="dz_buttons">
                {calendars.map(({ href, label }) => (
                    <a key={label} href={href} target="_blank" rel="noopener" data-part="button" className="dz_button">
                        {label}
                    </a>
                ))}
                <button type="button" onClick={downloadIcs} data-part="button" className="dz_button">
                    {labels.appleCalendar}
                </button>
            </div>
        </div>
    );
}

import { DesignSection } from '@/components/designs/DesignSection';
import { CalendarPart } from '@/components/designs/parts/CalendarPart';
import type { DesignParts } from '@/components/designs/parts/parts';
import { ScrollButtons } from '@/components/designs/parts/ScrollButtons';
import type { SheetProps } from '@/components/designs/proof/CountdownSheet';
import type { ProofEvent } from '@/components/designs/proof/proofEvent';
import { PROOF_WORDS } from '@/components/designs/proof/proofWords';
import { useMinuteClock } from '@/hooks/useMinuteClock';
import { scheduleValues } from '@/lib/designs/values/schedule';
import { feedScheduleDays } from '@/lib/feedSchedule';
import { localDateTime } from '@/lib/invitation/eventLinks';
import { INVITATION_LABELS } from '@/lib/invitation/labels';

// The sample as the server would send it. What it lacks isn't on the page.
const NOT_SHOWN = { eventId: '', endAt: null, locationAddress: null, rsvpEnabled: false, createdAt: '', deletedAt: null };
const detailOf = ({ startAt, timezone, sessions }: ProofEvent): Parameters<typeof feedScheduleDays>[0] => ({
    schedule: { startAt, timezone, endAt: null, coverageEndsAt: null, projectedCoverage: null, rsvpDeadline: null },
    sessions: (sessions ?? []).map((one) => ({ ...NOT_SHOWN, ...one, locationAddress: one.locationAddress ?? null })),
});

// The schedule, with a clock of its own: once a minute it looks again what is under way.
export function ScheduleSheet({ words, event, ...section }: SheetProps) {
    const { lang } = section;
    // Until the browser has the time, nothing has begun.
    const now = new Date(useMinuteClock() ?? 0);
    const days = feedScheduleDays(detailOf(event), now);
    if (!days.length) return null;

    const labels = INVITATION_LABELS[lang];
    const start = event.startAt && localDateTime(event.startAt, event.timezone);
    const parts: DesignParts = {
        calendar: () => (start ? <CalendarPart iso={start} title={labels.calendarEventTitle} labels={labels} /> : null),
        'scroll-buttons': () => <ScrollButtons previous={PROOF_WORDS.previous[lang]} next={PROOF_WORDS.next[lang]} />,
    };
    return <DesignSection {...section} values={scheduleValues(days, words, lang)} parts={parts} />;
}

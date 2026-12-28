import { DesignSection } from '@/components/designs/DesignSection';
import type { FeedDrawing } from '@/components/designs/feed/feedDrawing';
import { CalendarPart } from '@/components/designs/parts/CalendarPart';
import type { DesignParts } from '@/components/designs/parts/parts';
import { ScrollButtons } from '@/components/designs/parts/ScrollButtons';
import { SessionReplyPart } from '@/components/designs/parts/SessionReplyPart';
import { useFeedScheduleRsvp } from '@/hooks/useFeedScheduleRsvp';
import { useMinuteClock } from '@/hooks/useMinuteClock';
import { useModuleCopy } from '@/hooks/useModuleCopy';
import { scheduleValues } from '@/lib/designs/values/schedule';
import { drawsScheduleTimeline, feedScheduleDays, upcomingScheduleDays } from '@/lib/feedSchedule';

// The sessions still to come, with a clock of its own: once a minute it looks again what is under way. While the event has
// none, hosts get the app's card that adds them.
export function DesignSchedule({ section, base, words, app, ctx, design: { event }, isEditing, plain }: FeedDrawing) {
    // Until the browser has the time, nothing has begun.
    const now = new Date(useMinuteClock() ?? 0);
    const replyTo = useFeedScheduleRsvp(event);
    const replyLabel = useModuleCopy(event.eventType)('rsvp').name;
    if (!drawsScheduleTimeline(section, event)) return plain;
    const toCome = upcomingScheduleDays(event, now);
    // The host still moves or deletes the block once the last one is over.
    const days = toCome.length || !isEditing ? toCome : feedScheduleDays(event, now);
    if (!days.length) return isEditing ? plain : null;

    const sessions = days.flatMap(({ rows }) => rows.map((row) => row.session));
    const { startAt } = event.schedule;
    const parts: DesignParts = {
        calendar: () => startAt && <CalendarPart startAt={startAt} title={event.title} labels={ctx.labels} />,
        'scroll-buttons': () => <ScrollButtons previous={app.previous} next={app.next} />,
        'session-reply': (item) => {
            const session = sessions.find(({ id }) => id === item?.id);
            return session?.rsvpEnabled && replyTo && <SessionReplyPart {...replyTo(session.id)} label={replyLabel} session={session.title} />;
        },
    };
    return <DesignSection {...base} values={scheduleValues(days, words, base.lang, section)} parts={parts} />;
}

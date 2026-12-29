import { DesignSection } from '@/components/designs/DesignSection';
import type { SavedDrawing } from '@/components/designs/feed/feedDrawing';
import { CalendarPart } from '@/components/designs/parts/CalendarPart';
import { dateValues } from '@/lib/designs/values/date';

type DesignDateProps = SavedDrawing<'date'> & {
    // The moment it starts with its time zone, and its name, for a guest's calendar.
    design: { event: { title: string; schedule: { startAt?: string | null } } };
};

// The day of the event, with a guest's own calendar where the design has a place for it.
export function DesignDate({ section, base, words, ctx, design: { event } }: DesignDateProps) {
    const { startAt } = event.schedule;
    const calendar = () => startAt && <CalendarPart startAt={startAt} title={event.title} labels={ctx.labels} />;
    return <DesignSection {...base} values={dateValues(section, words, base.lang)} parts={{ calendar }} />;
}

import { EventLockNote } from '@/components/saveMyDate/editor/EventLockNote';
import type { EventFieldLink } from '@/lib/invitation/eventData';

type ScheduleLockNoteProps = {
    // The event's schedule page; without one only the note shows.
    href: EventFieldLink | undefined;
};

// Under a host's schedule while the event has no session (KAN-326): its rows come from the event's schedule, through
// the link. It takes the section's own text colour, so it reads on any theme.
export function ScheduleLockNote({ href }: ScheduleLockNoteProps) {
    return (
        <div className="mt-4 px-4 text-center font-sans opacity-80 [--smd-editor-muted:currentColor] [--smd-editor-text:currentColor]">
            {/* Note */}
            <EventLockNote source="schedule" href={href} />
        </div>
    );
}

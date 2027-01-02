import { FeedScheduleMore, FeedScheduleName, FeedScheduleNow } from '@/components/feed/sections/FeedScheduleEntry';
import { ProgramIconGlyph } from '@/components/saveMyDate/invitation/sections/info/ProgramIconGlyph';
import type { FeedScheduleItem } from '@/hooks/useFeedSchedule';
import type { FeedScheduleRsvpLink } from '@/hooks/useFeedScheduleRsvp';
import type { FeedScheduleLook } from '@/lib/feedScheduleLook';
import { cn } from '@/lib/utils';

export type FeedScheduleIconEntry = { item: FeedScheduleItem; titleId: string; rsvp: FeedScheduleRsvpLink | null };

type FeedScheduleIconsProps = { entries: readonly FeedScheduleIconEntry[]; look: FeedScheduleLook; nowLabel: string; rsvpName: string };

// The schedule as the original invitations draw it: the time, a round icon and the name in a straight list, with the
// feed's own additions under the name (Now, the place, the RSVP button).
export function FeedScheduleIcons({ entries, look, nowLabel, rsvpName }: FeedScheduleIconsProps) {
    return (
        <div role="list" className="program-icons-list" style={look.list}>
            {entries.map(({ item, titleId, rsvp }, index) => {
                const faded = item.state === 'done' && 'opacity-50';
                return (
                    <div key={item.id} role="listitem" className="program-icons-item">
                        {/* Time */}
                        <div className={cn('program-icons-time', faded)}>{item.time}</div>

                        {/* Icon */}
                        <div className={cn('program-icons-node-cell', index === 0 && 'is-first', index === entries.length - 1 && 'is-last', faded)}>
                            <div className="program-icons-node">
                                <span className="program-icons-icon">
                                    <ProgramIconGlyph icon={item.icon} />
                                </span>
                            </div>
                        </div>

                        {/* Name, place and RSVP */}
                        <div className={cn('program-icons-copy', faded)}>
                            <div className="program-icons-label">
                                <FeedScheduleName item={item} titleId={titleId} />
                            </div>
                            {item.state === 'now' && <FeedScheduleNow label={nowLabel} className="mt-1" />}
                            <FeedScheduleMore item={item} titleId={titleId} rsvp={rsvp} rsvpName={rsvpName} placeClassName="program-icons-description" />
                        </div>
                    </div>
                );
            })}
        </div>
    );
}

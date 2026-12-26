import { Countdown } from '@/components/feed/Countdown';

type FeedCountdownRowProps = { eventId: string; time: number };

// KAN-344: the countdown, centred under the date and place row (it was in the header).
export function FeedCountdownRow({ eventId, time }: FeedCountdownRowProps) {
    return (
        <div className="mt-2 flex w-full justify-center px-4">
            <Countdown eventId={eventId} time={time} />
        </div>
    );
}

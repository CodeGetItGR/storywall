import { AppIcon, type MessageApp } from '@/components/site/invitation/AppIcon';
import type { InvitationText } from '@/components/site/invitation/richText';
import { Loop } from '@/components/site/shared/motion/Loop';
import { cardFloat } from '@/lib/site/motion/invitation';
import { cn } from '@/lib/utils';

export type ScatteredReplyLook = {
    app: MessageApp;
    card: string;
    guest: string;
    icon: string;
    isNo?: boolean;
    place: string;
    turn: string;
};

type ScatteredReplyProps = { look: ScatteredReplyLook; order: number; t: InvitationText };

// One guest's reply in a chat app. Everything on it is a share of its width, so it shrinks as one piece.
export function ScatteredReply({ look, order, t }: ScatteredReplyProps) {
    const { app, card, guest, icon, isNo = false, place, turn } = look;
    const words = `rsvp.without.cards.${guest}`;

    return (
        <Loop className={cn('[container-type:inline-size] absolute', place)} move={cardFloat(order * 1.2)}>
            <div
                className={cn(
                    'absolute top-1/2 left-[17cqw] -mt-[13cqw] flex h-[26cqw] items-center gap-[4cqw] rounded-[4cqw] bg-white px-[4cqw] shadow-[0_5cqw_8cqw_-3cqw_rgba(40,35,30,.4)]',
                    card,
                    turn,
                )}
            >
                {/* App */}
                <span
                    className={cn(
                        'absolute -left-[17cqw] grid size-[14cqw] place-items-center rounded-full bg-white shadow-[0_2cqw_5cqw_-1cqw_rgba(40,35,30,.4)]',
                        icon,
                    )}
                >
                    <AppIcon app={app} className="size-[11cqw]" />
                </span>
                {/* Guest */}
                <span
                    className="size-[15.5cqw] shrink-0 rounded-full bg-cover bg-center"
                    style={{ backgroundImage: `url(/site/invitation/guest-${guest}.webp)` }}
                />
                {/* Reply */}
                <span className="block min-w-0 leading-none">
                    <span className="block text-[4.4cqw] font-semibold">{t(`${words}.name`)}</span>
                    <span className="mt-[1cqw] block text-[3.3cqw] text-[#8b867e]">{t(`${words}.when`)}</span>
                    <span
                        className={cn(
                            'mt-[1.4cqw] flex w-max items-center gap-[2.4cqw] rounded-full px-[4cqw] py-[1.9cqw] text-[4cqw] font-semibold',
                            isNo ? 'bg-[#fbe3e1] text-[#b3423b]' : 'bg-[#e3f1e4] text-[#2e5e35]',
                        )}
                    >
                        <span>{isNo ? '✕' : '✓'}</span>
                        {t(`${words}.reply`)}
                    </span>
                </span>
            </div>
        </Loop>
    );
}

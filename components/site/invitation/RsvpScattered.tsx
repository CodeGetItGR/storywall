import { INVITATION_RICH, type InvitationText } from '@/components/site/invitation/richText';
import { ScatteredReply, type ScatteredReplyLook } from '@/components/site/invitation/ScatteredReply';
import { SiteMotion } from '@/components/site/shared/motion/SiteMotion';
import { SITE_SERIF } from '@/components/site/shared/siteStyles';
import { cn } from '@/lib/utils';

// Where each card lies, on a phone and on a computer.
const REPLIES: ScatteredReplyLook[] = [
    {
        guest: 'katerina',
        app: 'Viber',
        turn: '-rotate-11 min-[601px]:-rotate-8',
        card: 'w-[72cqw]',
        icon: 'top-[22%]',
        place: '-top-[3%] left-[2%] w-[90%] min-[601px]:top-0 min-[601px]:left-[1%] min-[601px]:w-[72%] aspect-[545/269]',
    },
    {
        guest: 'petros',
        app: 'WhatsApp',
        isNo: true,
        turn: 'rotate-17 min-[601px]:rotate-14',
        card: 'w-[70cqw]',
        icon: 'top-0',
        place: 'top-[14%] right-[2%] w-[88%] min-[601px]:top-[20%] min-[601px]:right-0 min-[601px]:w-[69%] aspect-[518/284]',
    },
    {
        guest: 'maria',
        app: 'Messenger',
        turn: 'rotate-1 min-[601px]:rotate-3',
        card: 'w-[68cqw]',
        icon: 'top-[8%]',
        place: 'top-[32%] left-[4%] w-[84%] min-[601px]:top-[35%] min-[601px]:left-0 min-[601px]:w-[64%] aspect-[491/237]',
    },
    {
        guest: 'theodora',
        app: 'Email',
        turn: '-rotate-8 min-[601px]:-rotate-10',
        card: 'w-[74cqw]',
        icon: 'top-[30%]',
        place: 'top-[50%] left-[2%] w-[94%] min-[601px]:top-[51%] min-[601px]:left-[8%] min-[601px]:w-[79%] aspect-[599/288]',
    },
    {
        guest: 'giorgos',
        app: 'SMS',
        turn: 'rotate-1 min-[601px]:rotate-4',
        card: 'w-[70cqw]',
        icon: 'top-[16%]',
        place: 'top-[67%] right-[3%] w-[84%] min-[601px]:top-[67%] min-[601px]:right-0 min-[601px]:w-[63%] aspect-[481/231]',
    },
];

export function RsvpScattered({ t }: { t: InvitationText }) {
    return (
        <div className="flex flex-col overflow-hidden rounded-[32px] bg-[#efedeb] px-4.5 pt-6.5 pb-4.5 min-[601px]:px-9 min-[601px]:pt-9 min-[601px]:pb-7">
            {/* Words */}
            <p className="mb-4 inline-flex items-center gap-2.5 self-start rounded-full bg-[#3a3734] py-1.5 pr-4 pl-1.5 text-[13px] leading-none font-bold tracking-[.1em] text-white uppercase">
                <span aria-hidden="true" className="grid size-6.5 place-items-center rounded-full bg-white tracking-normal text-[#3a3734]">
                    ✕
                </span>
                {t('rsvp.without.label')}
            </p>
            <h3 className={cn(SITE_SERIF, 'mt-1 mb-1.5 text-[26px] leading-[1.12] text-[#5d5a57] min-[901px]:text-[30px]')}>
                {t('rsvp.without.heading')}
            </h3>
            <p className="text-[15px] leading-[1.35] text-[#4a4a4f]">{t.rich('rsvp.without.text', INVITATION_RICH)}</p>
            {/* Replies in five apps */}
            <SiteMotion
                aria-label={t('rsvp.without.cardsLabel')}
                className="relative mt-4.5 -mb-[16%] aspect-[480/760] w-full saturate-[.55] min-[601px]:-mx-5 min-[601px]:-mt-1 min-[601px]:mb-0 min-[601px]:aspect-square min-[601px]:w-[calc(100%+40px)]"
                role="img"
            >
                {REPLIES.map((look, index) => (
                    <ScatteredReply key={look.guest} look={look} order={index} t={t} />
                ))}
            </SiteMotion>
        </div>
    );
}

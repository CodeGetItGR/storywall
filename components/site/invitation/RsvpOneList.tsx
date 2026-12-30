import type { ReactNode } from 'react';

import { INVITATION_RICH, type InvitationText } from '@/components/site/invitation/richText';
import { Loop } from '@/components/site/shared/motion/Loop';
import { SITE_SERIF } from '@/components/site/shared/siteStyles';
import { LIST_ICONS } from '@/lib/site/motion/invitation';
import type { SiteMove } from '@/lib/site/motion/types';
import { cn } from '@/lib/utils';

type Row = { drawing: ReactNode; key: string; look: string; move: SiteMove };

const ROWS: Row[] = [
    {
        key: 'list',
        look: 'bg-[linear-gradient(135deg,#e6f1fd,#cfe2f8)] text-[#2f74c9]',
        move: LIST_ICONS.list,
        drawing: <path d="M4 6h16M4 12h16M4 18h10" />,
    },
    {
        key: 'coming',
        look: 'bg-[linear-gradient(135deg,#e1f6ec,#c7ebd8)] text-[#23885b]',
        move: LIST_ICONS.coming,
        drawing: (
            <>
                <circle cx="12" cy="12" r="9" />
                <path d="M8 12l3 3 5-6" />
            </>
        ),
    },
    {
        key: 'family',
        look: 'bg-[linear-gradient(135deg,#efe9fc,#ddd1f6)] text-[#7552c9]',
        move: LIST_ICONS.family,
        drawing: (
            <>
                <circle cx="9" cy="8" r="3" />
                <circle cx="17" cy="10" r="2.2" />
                <path d="M3 20c0-4 3-6 6-6s6 2 6 6M15 20c0-3 1.5-5 3.5-5S22 17 22 20" />
            </>
        ),
    },
    {
        key: 'live',
        look: 'bg-[linear-gradient(135deg,#ffe9e5,#fbd2cc)] text-[#dc4f58]',
        move: LIST_ICONS.live,
        drawing: <path d="M9 11V5a2 2 0 0 1 4 0v5h3.5a2.5 2.5 0 0 1 2.5 2.5V15a6 6 0 0 1-6 6h-1a6 6 0 0 1-5-2.7L4 14.5a1.6 1.6 0 0 1 2.5-2L9 15" />,
    },
    {
        key: 'reports',
        look: 'bg-[linear-gradient(135deg,#fff3da,#fce2ad)] text-[#c27f10]',
        move: LIST_ICONS.reports,
        drawing: (
            <>
                <path d="M6 9V3h12v6" />
                <rect height="8" rx="2" width="18" x="3" y="9" />
                <path d="M7 14h10v7H7z" fill="#fdeac5" />
            </>
        ),
    },
];

export function RsvpOneList({ t }: { t: InvitationText }) {
    return (
        <div className="flex flex-col rounded-[32px] bg-[linear-gradient(150deg,#fff1d4_0%,#fdf1e2_50%,#fbe4e4_100%)] px-5.5 pt-6.5 pb-5 shadow-[0_34px_60px_-34px_rgba(160,60,50,.45)] min-[901px]:px-9 min-[901px]:pt-9 min-[901px]:pb-7.5">
            {/* Words */}
            <p className="mb-4 inline-flex items-center gap-2.5 self-start rounded-full bg-[linear-gradient(90deg,#f26c6e,#ffb347)] py-1.5 pr-4 pl-1.5 text-[13px] leading-none font-bold tracking-[.1em] text-white uppercase">
                <span aria-hidden="true" className="grid size-6.5 place-items-center rounded-full bg-white tracking-normal text-[#e8615f]">
                    ✓
                </span>
                {t('rsvp.with.label')}
            </p>
            <h3 className={cn(SITE_SERIF, 'mt-3 mb-2 text-[26px] leading-[1.12] min-[901px]:text-[30px] [&>span]:font-bold')}>
                {t.rich('rsvp.with.heading', INVITATION_RICH)}
            </h3>
            <p className="text-[16px] leading-[1.5] text-[#6e6e73]">{t('rsvp.with.text')}</p>
            {/* What the host sees */}
            <ul className="mt-5.5">
                {ROWS.map(({ drawing, key, look, move }) => (
                    <li
                        className="group/row flex items-center gap-4 border-t border-[rgba(160,80,60,.14)] py-4.5 first:border-t-0 min-[901px]:py-5"
                        key={key}
                    >
                        <span
                            className={cn(
                                'grid size-14 shrink-0 place-items-center rounded-[17px] shadow-[0_8px_16px_-12px_rgba(120,60,40,.35)] transition-transform duration-350 ease-[cubic-bezier(.34,1.56,.64,1)] group-hover/row:scale-[1.12] group-hover/row:-rotate-8 motion-reduce:transform-none motion-reduce:transition-none',
                                look,
                            )}
                        >
                            <Loop aria-hidden="true" as="span" className="block" move={move}>
                                <svg
                                    className="size-6.5 overflow-visible"
                                    fill="none"
                                    stroke="currentColor"
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    strokeWidth="2.1"
                                    viewBox="0 0 24 24"
                                >
                                    {drawing}
                                </svg>
                            </Loop>
                        </span>
                        <span className="min-w-0">
                            <b className={cn(SITE_SERIF, 'block text-[21px] leading-[1.2]')}>{t(`rsvp.with.items.${key}.title`)}</b>
                            <span className="mt-1 block text-[15.5px] leading-[1.45] text-[#4a4a4f]">{t(`rsvp.with.items.${key}.text`)}</span>
                        </span>
                    </li>
                ))}
            </ul>
        </div>
    );
}

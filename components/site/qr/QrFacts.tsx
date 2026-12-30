import type { ReactNode } from 'react';

import { QrFactIcon, type QrFactIconName } from '@/components/site/qr/QrFactIcon';
import { SiteMotion } from '@/components/site/shared/motion/SiteMotion';
import { SITE_SERIF } from '@/components/site/shared/siteStyles';
import { cn } from '@/lib/utils';

export type QrFact = { icon: QrFactIconName; text: ReactNode };

// The words a fact stands out with, on a line of their own.
export function QrFactStrong({ children }: { children: ReactNode }) {
    return <b className={cn(SITE_SERIF, 'block leading-[1.15] font-normal text-[#141414]')}>{children}</b>;
}

// Three or four short facts in a row, each with its icon. On a phone: three narrow columns, or four in two rows.
export function QrFacts({ facts }: { facts: QrFact[] }) {
    const isFour = facts.length === 4;

    return (
        <SiteMotion>
            <ul
                className={cn(
                    'grid',
                    isFour
                        ? 'mt-7 grid-cols-2 gap-x-2.5 gap-y-6.5 min-[901px]:mt-10 min-[901px]:grid-cols-[repeat(4,auto)] min-[901px]:justify-between min-[901px]:gap-5'
                        : 'mx-2 mt-7.5 mb-6 grid-cols-3 gap-1.5 min-[901px]:mx-auto min-[901px]:mt-11 min-[901px]:mb-0 min-[901px]:max-w-245 min-[901px]:gap-6',
                )}
            >
                {facts.map(({ icon, text }) => (
                    <li
                        className={cn(
                            'group flex flex-col items-center gap-2.5 text-center min-[901px]:flex-row min-[901px]:justify-center min-[901px]:text-left',
                            isFour ? 'min-[901px]:gap-3.25 min-[901px]:max-[1080px]:gap-2.5' : 'min-[901px]:gap-4',
                        )}
                        key={icon}
                    >
                        <QrFactIcon
                            className={
                                isFour
                                    ? 'size-14.5 rounded-[19px] min-[901px]:max-[1080px]:size-12 min-[901px]:max-[1080px]:rounded-[16px]'
                                    : 'size-13.5 rounded-[18px] max-[900px]:[--icon:31px] min-[901px]:size-15.5 min-[901px]:rounded-[21px]'
                            }
                            name={icon}
                        />
                        <p
                            className={cn(
                                'text-[#444]',
                                isFour
                                    ? 'text-[15.5px] leading-[1.3] min-[901px]:max-[1080px]:text-[14px] [&>b]:mt-0.5 [&>b]:text-[20px] [&>b]:whitespace-nowrap min-[901px]:[&>b]:text-[21px] min-[901px]:max-[1080px]:[&>b]:text-[18px]'
                                    : 'text-[13.5px] leading-[1.25] min-[901px]:text-[17px] min-[901px]:leading-[1.3] [&>b]:mt-0.5 [&>b]:text-[16.5px] min-[901px]:[&>b]:mt-0 min-[901px]:[&>b]:text-[23px] min-[901px]:[&>b]:whitespace-nowrap',
                            )}
                        >
                            {text}
                        </p>
                    </li>
                ))}
            </ul>
        </SiteMotion>
    );
}

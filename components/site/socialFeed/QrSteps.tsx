import { useTranslations } from 'next-intl';

import { SITE_SERIF } from '@/components/site/shared/siteStyles';
import { FeedLoop, FeedScene } from '@/components/site/socialFeed/FeedMotion';
import { FeedTile, type FeedTileIcon } from '@/components/site/socialFeed/FeedTile';
import { cn } from '@/lib/utils';

const ICONS: FeedTileIcon[] = ['scan', 'upload', 'album'];
// When the line to the next step fills, in percent of the turn.
const LINES = [
    [8, 16],
    [18, 59],
] as const;
const LINE =
    'absolute rounded-[4px] top-[calc(50%_+_50px)] left-10 w-1 h-[calc(100%_-_50px)] min-[901px]:top-11.75 min-[901px]:left-[calc(50%_+_66px)] min-[901px]:w-[calc(100%_-_112px)] min-[901px]:h-1';

// Scan, upload, all together: each step lights up in turn, and the line to the next one fills.
export function QrSteps() {
    const t = useTranslations('SiteSocialFeed.qr.with');
    const steps = t.raw('steps') as { title: string }[];

    return (
        <FeedScene phoneRate={1.6} rate={1.35} start={0.9}>
            <ol className="grid grid-cols-1 gap-12.5 px-6 pt-14.5 pb-0 min-[901px]:grid-cols-3 min-[901px]:gap-x-5 min-[901px]:gap-y-0 min-[901px]:px-11 min-[901px]:pt-14.5 min-[901px]:pb-1.5 min-[901px]:max-[1081px]:px-7 min-[901px]:max-[1081px]:pt-14.5 min-[901px]:max-[1081px]:pb-1.5">
                {steps.map(({ title }, index) => {
                    const line = LINES.at(index);
                    return (
                        <li
                            className="group/tile relative flex items-center gap-6 text-left min-[901px]:block min-[901px]:min-h-0 min-[901px]:gap-0 min-[901px]:text-center"
                            key={title}
                        >
                            {/* Line to the next step */}
                            {line && (
                                <>
                                    <span aria-hidden="true" className={cn(LINE, 'bg-[rgba(230,130,100,.22)]')} />
                                    <FeedLoop
                                        aria-hidden="true"
                                        as="span"
                                        className={cn(LINE, 'hidden origin-left bg-[linear-gradient(90deg,#f0686f,#f9a14f)] min-[901px]:block')}
                                        play={['stepLine', 'X', ...line]}
                                    />
                                    <FeedLoop
                                        aria-hidden="true"
                                        as="span"
                                        className={cn(LINE, 'origin-top bg-[linear-gradient(180deg,#f0686f,#f9a14f)] min-[901px]:hidden')}
                                        play={['stepLine', 'Y', ...line]}
                                    />
                                </>
                            )}
                            {/* Drawing and number */}
                            <FeedLoop
                                className="relative size-21 flex-none text-[12px] min-[901px]:mx-auto min-[901px]:my-0 min-[901px]:size-24.5 min-[901px]:flex-[0_1_auto]"
                                play={['stepGrow', index]}
                            >
                                <FeedTile
                                    className="size-21 rounded-[27px] min-[901px]:size-24.5 min-[901px]:rounded-[32px]"
                                    icon={ICONS[index]}
                                    iconClassName="size-11.5 min-[901px]:size-13.5"
                                />
                                <span
                                    aria-hidden="true"
                                    className={cn(
                                        SITE_SERIF,
                                        'absolute -top-2.75 -right-2.75 size-9 rounded-full bg-white text-center text-[21px] leading-[36px] font-normal text-[#d9404f] shadow-[0_8px_16px_-6px_rgba(120,50,40,.45)] min-[901px]:-top-3.25 min-[901px]:-right-3.25 min-[901px]:size-10 min-[901px]:text-[23px] min-[901px]:leading-[40px]',
                                    )}
                                >
                                    {index + 1}
                                </span>
                            </FeedLoop>
                            {/* Words */}
                            <div>
                                <h4
                                    className={cn(
                                        SITE_SERIF,
                                        'relative mx-0 mt-0 mb-1.25 w-fit text-[32px] leading-[1.1] font-normal min-[901px]:mx-0 min-[901px]:mt-6.5 min-[901px]:mb-2 min-[901px]:w-auto min-[901px]:text-[38px] min-[901px]:max-[1081px]:text-[33px]',
                                    )}
                                >
                                    {title}
                                    <FeedLoop aria-hidden="true" as="span" className="absolute inset-0 text-[#e2505f]" play={['stepGlow', index]}>
                                        {title}
                                    </FeedLoop>
                                </h4>
                                <p className="max-w-67.5 text-[18px] leading-[1.4] text-balance text-[#3b3b3b] min-[901px]:mx-auto min-[901px]:my-0 min-[901px]:text-[19px]">
                                    {t.rich(`steps.${index}.text`, { b: (chunks) => <b className="text-[#141414]">{chunks}</b> })}
                                </p>
                            </div>
                        </li>
                    );
                })}
            </ol>
        </FeedScene>
    );
}

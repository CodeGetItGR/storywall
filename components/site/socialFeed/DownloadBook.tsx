import { useTranslations } from 'next-intl';

import { SITE_SERIF } from '@/components/site/shared/siteStyles';
import { FeedImage } from '@/components/site/socialFeed/FeedImage';
import { FeedLoop } from '@/components/site/socialFeed/FeedMotion';
import { handFont } from '@/components/site/socialFeed/handFont';
import { cn } from '@/lib/utils';

const PICTURE_SIZES = '(min-width: 901px) 220px, 40vw';

// The guest book as a PDF: its cover opens on the wishes and closes again.
export function DownloadBook() {
    const t = useTranslations('SiteSocialFeed.host.downloads');
    const texts = useTranslations('SiteSocialFeed.qr.with').raw('photos') as { alt: string }[];
    const covers = useTranslations('SiteSocialFeed.feed.reactions');

    return (
        <div className="absolute bottom-[2cqw] left-[50cqw] h-[56cqw] w-[42cqw] perspective-[110cqw] min-[901px]:bottom-[4.5cqw] min-[901px]:left-[73.5cqw] min-[901px]:h-[28cqw] min-[901px]:w-[21cqw]">
            <FeedLoop className="relative size-full" play="BOOK_SLIDE">
                {/* Wishes */}
                <div className="absolute inset-0 overflow-hidden rounded-[0_2.1cqw_2.1cqw_0] bg-[linear-gradient(90deg,#efe6dd,#fffdfa_9%)] p-[4.2cqw] shadow-[0_30px_46px_-26px_rgba(120,60,40,.6)] min-[901px]:rounded-[0_1.05cqw_1.05cqw_0] min-[901px]:p-[2.1cqw]">
                    <small className="mb-[3.78cqw] block text-[2.1cqw] leading-none font-semibold tracking-[.08em] text-[#e2704f] uppercase min-[901px]:mb-[1.89cqw] min-[901px]:text-[1.05cqw]">
                        {t('book')}
                    </small>
                    {(t.raw('wishes') as { text: string; name: string }[]).map(({ text, name }) => (
                        <div key={name}>
                            <p
                                className={cn(
                                    handFont.className,
                                    'text-[3.696cqw] leading-[1.35] font-normal text-[#3d3a52] min-[901px]:text-[1.848cqw]',
                                )}
                            >
                                {text}
                            </p>
                            <span
                                className={cn(
                                    handFont.className,
                                    'mx-0 mt-[.84cqw] mb-[3.78cqw] block text-right text-[3.15cqw] leading-[1.2] font-normal text-[#e2704f] min-[901px]:mx-0 min-[901px]:mt-[.42cqw] min-[901px]:mb-[1.89cqw] min-[901px]:text-[1.575cqw]',
                                )}
                            >
                                {name}
                            </span>
                        </div>
                    ))}
                </div>
                {/* Cover, and its back */}
                <div className="absolute inset-0 perspective-[110cqw]">
                    <FeedLoop className="absolute inset-0 origin-[0_50%] transform-3d" play="BOOK_COVER">
                        <div className="absolute inset-0 overflow-hidden rounded-[0_2.1cqw_2.1cqw_0] bg-[#fffdfa] text-center shadow-[inset_6px_0_9px_-6px_rgba(90,50,40,.4)] backface-hidden min-[901px]:rounded-[0_1.05cqw_1.05cqw_0]">
                            <FeedImage
                                alt={covers('photoAlt')}
                                className="block h-[58%] w-full max-w-full object-cover"
                                name="couple-beach"
                                sizes={PICTURE_SIZES}
                            />
                            <b
                                className={cn(
                                    SITE_SERIF,
                                    'mt-[5.46cqw] block text-[6.51cqw] leading-[1.1] font-normal min-[901px]:mt-[2.73cqw] min-[901px]:text-[3.255cqw]',
                                )}
                            >
                                {t('book')}
                            </b>
                            <span className="mt-[1.68cqw] block text-[2.94cqw] text-[#857b74] min-[901px]:mt-[.84cqw] min-[901px]:text-[1.47cqw]">
                                {t('bookNames')}
                            </span>
                        </div>
                        <div className="absolute inset-0 transform-[rotateY(180deg)] overflow-hidden rounded-[2.1cqw_0_0_2.1cqw] bg-[#fffdfa] p-[3.36cqw] backface-hidden min-[901px]:rounded-[1.05cqw_0_0_1.05cqw] min-[901px]:p-[1.68cqw]">
                            <FeedImage
                                alt={texts[11].alt}
                                className="block h-[78%] w-full max-w-full rounded-[1.26cqw] object-cover min-[901px]:rounded-[.63cqw]"
                                name="paris-airport"
                                sizes={PICTURE_SIZES}
                            />
                            <p
                                className={cn(
                                    handFont.className,
                                    'mx-0 mt-[2.52cqw] mb-0 text-center text-[3.36cqw] leading-[1.1] font-normal text-[#3d3a52] min-[901px]:mx-0 min-[901px]:mt-[1.26cqw] min-[901px]:mb-0 min-[901px]:text-[1.68cqw]',
                                )}
                            >
                                {t('bookLine')}
                            </p>
                        </div>
                    </FeedLoop>
                </div>
                <span className="absolute top-[-3.78cqw] right-[-3.78cqw] z-3 rotate-6 rounded-[2.52cqw] bg-[#e9505e] px-[3.36cqw] py-[2.1cqw] text-[3.57cqw] leading-none font-bold text-white shadow-[0_10px_18px_-8px_rgba(190,50,60,.8)] min-[901px]:top-[-1.89cqw] min-[901px]:right-[-1.89cqw] min-[901px]:rounded-[1.26cqw] min-[901px]:px-[1.68cqw] min-[901px]:py-[1.05cqw] min-[901px]:text-[1.785cqw]">
                    PDF
                </span>
            </FeedLoop>
        </div>
    );
}

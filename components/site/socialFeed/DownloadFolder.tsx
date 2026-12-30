import { useTranslations } from 'next-intl';

import { SITE_SERIF } from '@/components/site/shared/siteStyles';
import { FeedImage } from '@/components/site/socialFeed/FeedImage';
import { FeedLoop } from '@/components/site/socialFeed/FeedMotion';
import { cn } from '@/lib/utils';

// The photos in the order they fall. `text`: where their words are among the guests' photos of the QR section. `--x`
// and `--r`: how far to the side and how tilted each one falls.
const PHOTOS = [
    { name: 'church-guests', text: 4, className: '[--x:-46%] [--r:-9deg]' },
    { name: 'newlyweds-arrive', text: 5, className: '[--x:30%] [--r:7deg]' },
    { name: 'first-dance', text: 7, className: '[--x:-14%] [--r:-5deg]' },
    { name: 'paris', text: 12, className: '[--x:52%] [--r:10deg]' },
    { name: 'dance-floor', text: 8, className: '[--x:-60%] [--r:-11deg]' },
    { name: 'bride-earring', text: 3, className: '[--x:12%] [--r:6deg]' },
    { name: 'groom-friends', text: 2, className: '[--x:-32%] [--r:-7deg]' },
    { name: 'party', text: 9, className: '[--x:44%] [--r:9deg]' },
] as const;

// The event's photos and videos fall into one folder.
export function DownloadFolder() {
    const t = useTranslations('SiteSocialFeed.host.downloads');
    const texts = useTranslations('SiteSocialFeed.qr.with').raw('photos') as { alt: string }[];

    return (
        <div className="absolute top-[35cqw] bottom-auto left-[11cqw] h-[54.6cqw] w-[78cqw] min-[901px]:top-auto min-[901px]:bottom-[4.5cqw] min-[901px]:left-[10cqw] min-[901px]:h-[25.2cqw] min-[901px]:w-[36cqw]">
            {/* Back */}
            <div className="absolute inset-0 rounded-[4.29cqw] bg-[linear-gradient(#e2574f,#d9504f)] before:absolute before:top-[-4.29cqw] before:left-0 before:h-[10.92cqw] before:w-[40%] before:rounded-t-[3.9cqw] before:bg-[#e2574f] before:content-[''] min-[901px]:rounded-[1.98cqw] min-[901px]:before:top-[-1.98cqw] min-[901px]:before:h-[5.04cqw] min-[901px]:before:rounded-t-[1.8cqw]" />
            {/* Photos */}
            {PHOTOS.map(({ className, name, text }, index) => (
                <FeedLoop
                    className={cn(
                        'absolute bottom-[22%] left-[29%] w-[42%] rounded-[2.34cqw] bg-white p-[1.3%] shadow-[0_14px_26px_-12px_rgba(110,40,40,.5)] min-[901px]:rounded-[1.08cqw]',
                        className,
                    )}
                    key={name}
                    play={['folderPhoto', index]}
                >
                    <FeedImage
                        alt={texts[text].alt}
                        className="block aspect-[1] h-auto w-full max-w-full rounded-[1.716cqw] object-cover min-[901px]:rounded-[.792cqw]"
                        name={name}
                        sizes="(min-width: 901px) 160px, 33vw"
                    />
                </FeedLoop>
            ))}
            {/* Front */}
            <FeedLoop
                className="absolute top-[26%] right-[-1.5%] bottom-[-2%] left-[-1.5%] flex origin-[50%_100%] flex-col rounded-[4.68cqw] bg-[linear-gradient(150deg,#ff8f7a,#f7705f_55%,#f58f45)] p-[5.85cqw] text-white shadow-[0_34px_50px_-28px_rgba(190,70,50,.75),inset_0_2px_0_rgba(255,255,255,.4)] min-[901px]:rounded-[2.16cqw] min-[901px]:p-[2.7cqw]"
                play="FOLDER_FRONT"
            >
                <b className={cn(SITE_SERIF, 'text-[6.63cqw] leading-[1.15] font-normal min-[901px]:text-[3.06cqw]')}>{t('folder')}</b>
                <span className="mt-auto text-[3.432cqw] leading-[1.3] font-semibold min-[901px]:text-[1.584cqw]">{t('folderCount')}</span>
                <span className="mt-[2.34cqw] block h-[1.716cqw] overflow-hidden rounded-[9px] bg-[rgba(255,255,255,.35)] min-[901px]:mt-[1.08cqw] min-[901px]:h-[.792cqw]">
                    <FeedLoop as="span" className="block h-full origin-[0_50%] rounded-[9px] bg-white" play="FOLDER_BAR" />
                </span>
            </FeedLoop>
        </div>
    );
}

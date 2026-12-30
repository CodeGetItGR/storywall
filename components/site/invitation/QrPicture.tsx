import type { InvitationText } from '@/components/site/invitation/richText';
import { SampleQr } from '@/components/site/invitation/SampleQr';
import { SmallPrint, type SmallPrintLook } from '@/components/site/invitation/SmallPrint';
import { Loop } from '@/components/site/shared/motion/Loop';
import { SiteMotion } from '@/components/site/shared/motion/SiteMotion';
import { SitePhone } from '@/components/site/shared/SitePhone';
import type { Locale } from '@/i18n/config';
import { EXTRA_SCAN } from '@/lib/site/motion/invitation';
import { siteScreen } from '@/lib/site/screens';
import { cn } from '@/lib/utils';

const PRINTS: SmallPrintLook[] = [
    { photo: 'arriving', className: 'left-[5%] top-[25%] h-[23cqw] w-[13cqw] -rotate-10 opacity-45' },
    { photo: 'church', className: 'left-[52%] top-[3%] h-[10cqw] w-[8cqw] -rotate-10 opacity-40' },
    { photo: 'friends', className: 'left-[83%] top-[28%] h-[8cqw] w-[11cqw] -rotate-13 opacity-45' },
    { photo: 'party', className: 'left-[66%] top-[2%] h-[24cqw] w-[23cqw] rotate-10 pt-[4.4cqw]' },
    { photo: 'dance', className: 'left-[48%] top-[74%] h-[21cqw] w-[26cqw] -rotate-10' },
    { photo: 'arriving', className: 'left-[80%] top-[48%] h-[13cqw] w-[11cqw] rotate-13' },
];

// The gallery on a phone, the page the code opens behind it, and guests' photos all around.
export function QrPicture({ locale, t }: { locale: Locale; t: InvitationText }) {
    return (
        <SiteMotion className="[container-type:inline-size] relative aspect-[1000/1095] w-full max-w-71.5">
            {/* Photos: decoration */}
            <div aria-hidden="true">
                {PRINTS.map((print) => (
                    <SmallPrint key={print.className} {...print} />
                ))}
            </div>
            {/* What the code opens */}
            <SitePhone
                alt={t('extras.cards.qr.secondAlt')}
                className="absolute top-[14.5%] left-[47%] w-[34.5%]"
                screen={siteScreen('qr-choices', locale)}
                sizes="101px"
            />
            {/* The gallery */}
            <SitePhone
                alt={t('extras.cards.qr.alt')}
                className="absolute top-[11.2%] left-[17%] w-[38%]"
                screen={siteScreen('gallery', locale)}
                sizes="111px"
            />
            {/* The code on the table, being scanned: decoration */}
            <div
                aria-hidden="true"
                className="absolute top-[50%] left-[3%] size-[20.5cqw] rotate-9 bg-white p-[1.6cqw] shadow-[0_2cqw_5cqw_-1cqw_rgba(40,35,30,.45)]"
            >
                <SampleQr className="size-full" />
                <Loop className="absolute -inset-[1cqw]" move={EXTRA_SCAN.frame}>
                    {[
                        'top-0 left-0 border-t-[1cqw] border-l-[1cqw] rounded-tl-[2.4cqw]',
                        'top-0 right-0 border-t-[1cqw] border-r-[1cqw] rounded-tr-[2.4cqw]',
                        'bottom-0 left-0 border-b-[1cqw] border-l-[1cqw] rounded-bl-[2.4cqw]',
                        'right-0 bottom-0 border-r-[1cqw] border-b-[1cqw] rounded-br-[2.4cqw]',
                    ].map((corner) => (
                        <span className={cn('absolute size-[5cqw] border-[#22c55e]', corner)} key={corner} />
                    ))}
                </Loop>
                <Loop
                    className="absolute top-[7cqw] left-[1.6cqw] h-[4.6cqw] w-[17.3cqw] border-b-[.6cqw] border-[#22c55e] bg-[#22c55e]/20"
                    move={EXTRA_SCAN.line}
                />
            </div>
            <span
                aria-hidden="true"
                className="absolute top-[90%] left-[45%] size-[5.5cqw] bg-contain bg-center bg-no-repeat"
                style={{ backgroundImage: 'url(/site/invitation/emoji-heart.webp)' }}
            />
            <span
                aria-hidden="true"
                className="absolute top-[40%] left-[83%] size-[5cqw] bg-contain bg-center bg-no-repeat"
                style={{ backgroundImage: 'url(/site/invitation/emoji-fire.webp)' }}
            />
        </SiteMotion>
    );
}

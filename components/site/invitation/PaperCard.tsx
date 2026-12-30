import { FEATURE_CARD, FEATURE_TEXT, FeatureHead } from '@/components/site/invitation/FeatureCard';
import { INVITATION_RICH, type InvitationText } from '@/components/site/invitation/richText';
import { SampleQr } from '@/components/site/invitation/SampleQr';
import { SITE_SERIF } from '@/components/site/shared/siteStyles';
import { cn } from '@/lib/utils';

const CHIP = 'rounded-full bg-white px-3.5 py-1.75 text-[13px] leading-none font-semibold shadow-[0_2px_8px_rgba(20,20,20,.06)]';

export function PaperCard({ t }: { t: InvitationText }) {
    return (
        <article
            className={cn(
                FEATURE_CARD,
                'flex flex-col bg-[linear-gradient(100deg,#fad4ca_0%,#fde5d6_50%,#fef0c8_100%)] min-[901px]:col-span-12 min-[901px]:min-h-57.5 min-[901px]:flex-row min-[901px]:items-center min-[901px]:gap-8 min-[901px]:py-0',
            )}
        >
            {/* Words */}
            <div className="min-w-0 min-[901px]:flex-1">
                <FeatureHead icon="printer" title={t('features.paper.title')} />
                <p className={FEATURE_TEXT}>{t('features.paper.text')}</p>
                <ul className="mt-3.5 flex flex-wrap gap-2">
                    <li className={CHIP}>{t('features.paper.qr')}</li>
                    <li className={cn(CHIP, 'text-[#2b9a55]')}>{t('features.paper.free')}</li>
                </ul>
            </div>
            {/* A paper invitation with its QR code: decoration */}
            <div
                aria-hidden="true"
                className="relative -mb-6 h-57.5 w-75 shrink-0 origin-bottom self-center max-[900px]:-mt-1 max-[900px]:scale-85 min-[901px]:mb-0"
            >
                <div className="absolute top-8.5 left-6.5 h-53 w-37.5 -rotate-7 rounded-[6px] bg-[#fbf7f1] shadow-[0_14px_30px_rgba(20,20,20,.12)]" />
                <div className="absolute top-5.5 left-21 flex h-56.5 w-40 rotate-4 flex-col items-center gap-2 rounded-[6px] bg-white px-3.5 pt-5.5 text-center shadow-[0_18px_36px_rgba(20,20,20,.16)] transition-transform duration-350 group-hover/card:-translate-y-1 group-hover/card:-rotate-1 motion-reduce:transition-none">
                    <span className="text-[10px] leading-none tracking-[.2em] text-[#a08d7a] uppercase">{t('features.paper.invited')}</span>
                    <span className={cn(SITE_SERIF, 'text-[20px] leading-[1.1]')}>{t.rich('features.paper.names', INVITATION_RICH)}</span>
                    <span className="h-px w-10 shrink-0 bg-[#e6d6c4]" />
                    <span className="text-[10px] leading-[1.3] text-[#7a6a5c]">{t.rich('features.paper.when', INVITATION_RICH)}</span>
                    <span className="mt-1 rounded-[6px] border border-[#eee] bg-white p-1.25">
                        <SampleQr className="size-16" />
                    </span>
                </div>
            </div>
        </article>
    );
}

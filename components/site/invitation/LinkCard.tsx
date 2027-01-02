import { AppIcon, MESSAGE_APPS } from '@/components/site/invitation/AppIcon';
import { FEATURE_CARD, FEATURE_TEXT, FeatureHead } from '@/components/site/invitation/FeatureCard';
import { INVITATION_RICH, type InvitationText } from '@/components/site/invitation/richText';
import { cn } from '@/lib/utils';

export function LinkCard({ t }: { t: InvitationText }) {
    return (
        <article
            className={cn(
                FEATURE_CARD,
                'bg-[linear-gradient(110deg,#d6f1f4_0%,#e7f6ee_45%,#f8fbe4_100%)] min-[901px]:col-span-5 min-[901px]:min-h-90',
            )}
        >
            <FeatureHead icon="link" shineDelay={3.6} title={t.rich('features.link.title', INVITATION_RICH)} />
            <p className={FEATURE_TEXT}>{t('features.link.text')}</p>
            {/* Where it is sent */}
            <ul className="mt-4.5 flex flex-wrap gap-2">
                {MESSAGE_APPS.map((app) => (
                    <li
                        className="inline-flex items-center gap-2 rounded-full bg-white py-1.75 pr-3.5 pl-1.75 text-[13px] font-bold shadow-[0_8px_16px_-12px_rgba(0,0,0,.35)]"
                        key={app}
                    >
                        <AppIcon app={app} className="size-6" />
                        {app}
                    </li>
                ))}
            </ul>
            {/* What a link looks like: a picture, so there is nothing to press */}
            <div
                aria-hidden="true"
                className="mt-5.5 flex items-center gap-2.5 rounded-[16px] bg-white py-3 pr-3 pl-4 text-[14px] font-semibold shadow-[0_10px_22px_-16px_rgba(0,0,0,.35)]"
            >
                <span className="min-w-0 flex-1 truncate text-[#555]">storywall.gr/maria-nikos</span>
                <span className="rounded-full bg-[linear-gradient(90deg,#f26c6e,#ffc644)] px-3.5 py-1.75 text-[12px] font-bold text-white uppercase">
                    {t('features.link.copy')}
                </span>
            </div>
        </article>
    );
}

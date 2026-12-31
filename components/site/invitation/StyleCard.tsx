import { FEATURE_CARD, FEATURE_TEXT, FeatureHead } from '@/components/site/invitation/FeatureCard';
import { InvitationMarquee } from '@/components/site/invitation/InvitationMarquee';
import { INVITATION_RICH, type InvitationText } from '@/components/site/invitation/richText';
import { StylePictures } from '@/components/site/invitation/StylePictures';
import type { Locale } from '@/i18n/config';
import type { InvitationThemeCardDto } from '@/lib/invitation/themeCatalogue';
import { cn } from '@/lib/utils';

type StyleCardProps = { locale: Locale; t: InvitationText; themes: readonly InvitationThemeCardDto[] };

export function StyleCard({ locale, t, themes }: StyleCardProps) {
    return (
        <article
            className={cn(
                FEATURE_CARD,
                'bg-[linear-gradient(110deg,#f8cfdf_0%,#fbe7ef_45%,#e7dbf9_100%)] min-[901px]:col-span-7 min-[901px]:min-h-90 motion-reduce:min-[901px]:min-h-112',
            )}
        >
            <FeatureHead icon="look" shineDelay={2.4} title={t('features.style.title')} />
            <p className={FEATURE_TEXT}>{t.rich('features.style.text', INVITATION_RICH)}</p>
            {/* Designs passing by, cut by the edge of the card. Without movement they stay whole, over the scrollbar. */}
            <InvitationMarquee
                className="-mx-4.5 mt-1 -mb-16 h-75 motion-reduce:-mb-4 motion-reduce:h-79 min-[901px]:absolute min-[901px]:inset-x-0 min-[901px]:top-32 min-[901px]:-bottom-10 min-[901px]:m-0 min-[901px]:h-auto motion-reduce:min-[901px]:bottom-2 motion-reduce:min-[901px]:m-0 motion-reduce:min-[901px]:h-auto"
                copy={<StylePictures locale={locale} t={t} themes={themes} />}
                label={t('features.style.title')}
                seconds={46}
                trackClassName="pt-6 motion-reduce:pb-4"
            >
                <StylePictures locale={locale} t={t} themes={themes} />
            </InvitationMarquee>
        </article>
    );
}

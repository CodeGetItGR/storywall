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
                'h-95 bg-[linear-gradient(110deg,#f8cfdf_0%,#fbe7ef_45%,#e7dbf9_100%)] min-[901px]:col-span-7 min-[901px]:h-90',
            )}
        >
            <FeatureHead icon="look" shineDelay={2.4} title={t('features.style.title')} />
            <p className={FEATURE_TEXT}>{t.rich('features.style.text', INVITATION_RICH)}</p>
            {/* Designs passing by */}
            <InvitationMarquee
                className="absolute inset-x-0 top-30 -bottom-10 min-[901px]:top-32"
                copy={<StylePictures locale={locale} t={t} themes={themes} />}
                seconds={46}
                trackClassName="pt-6"
            >
                <StylePictures locale={locale} t={t} themes={themes} />
            </InvitationMarquee>
        </article>
    );
}

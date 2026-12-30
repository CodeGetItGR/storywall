import { useTranslations } from 'next-intl';

import { ProtectedImage } from '@/components/common/ProtectedImage';
import type { InvitationText } from '@/components/site/invitation/richText';
import { ShowcasePicture } from '@/components/site/shared/ShowcasePicture';
import type { Locale } from '@/i18n/config';
import type { InvitationThemeCardDto } from '@/lib/invitation/themeCatalogue';
import { stripThemes } from '@/lib/site/invitationPage';
import { type InvitationTop, invitationTop } from '@/lib/site/invitationTops';

// Shown when there are too few real designs to fill the strip.
const OWN_PICTURES: { alt: string; name: InvitationTop }[] = [
    { name: 'wedding', alt: 'hero.weddingAlt' },
    { name: 'baptism', alt: 'hero.baptismAlt' },
    { name: 'wedding-dark', alt: 'hero.weddingAlt' },
];
const PICTURE =
    'relative mr-3.5 aspect-[3/4] h-full shrink-0 overflow-hidden rounded-[18px] shadow-[0_16px_30px_-18px_rgba(60,40,20,.5)] even:-translate-y-5.5';
const SIZES = '210px';

type StylePicturesProps = { locale: Locale; t: InvitationText; themes: readonly InvitationThemeCardDto[] };

export function StylePictures({ locale, t, themes }: StylePicturesProps) {
    const showcase = useTranslations('SiteShared.showcase');
    const real = stripThemes(themes);

    return (
        <div className="flex h-full">
            {real.map((theme) => (
                <div className={PICTURE} key={`${theme.eventType}-${theme.slug}`}>
                    <ShowcasePicture
                        alt={showcase('designLabel', { name: theme.name })}
                        className="object-cover object-top"
                        sizes={SIZES}
                        theme={theme}
                    />
                </div>
            ))}
            {real.length === 0 &&
                [...OWN_PICTURES, ...OWN_PICTURES].map(({ alt, name }, index) => (
                    <div className={PICTURE} key={index}>
                        <ProtectedImage fill alt={t(alt)} className="object-cover object-top" sizes={SIZES} src={invitationTop(name, locale).src} />
                    </div>
                ))}
        </div>
    );
}

import { ProtectedImage } from '@/components/common/ProtectedImage';
import { EditorThemeSheet } from '@/components/site/invitation/EditorThemeSheet';
import { EditorTools } from '@/components/site/invitation/EditorTools';
import { PhoneScene } from '@/components/site/invitation/PhoneScene';
import type { InvitationText } from '@/components/site/invitation/richText';
import { Loop } from '@/components/site/shared/motion/Loop';
import { SiteMotion } from '@/components/site/shared/motion/SiteMotion';
import type { Locale } from '@/i18n/config';
import { invitationTop } from '@/lib/site/invitationTops';
import { EDITOR } from '@/lib/site/motion/invitation';
import { siteScreen } from '@/lib/site/screens';

const FRONT_SIZES = '(min-width: 901px) 251px, 39vw';

// The editor in one picture: lettering styles and tools on the left, the invitation in front, the designs behind. A
// design is tapped and the invitation changes. Sizes are shares of the picture's width, so it scales as one piece.
export function EditorPicture({ locale, t }: { locale: Locale; t: InvitationText }) {
    return (
        <SiteMotion
            aria-label={t('features.editor.alt')}
            className="[container-type:inline-size] pointer-events-none relative -mx-1.5 mt-4.5 aspect-[1352/839] overflow-hidden min-[901px]:absolute min-[901px]:bottom-0 min-[901px]:-left-1 min-[901px]:m-0 min-[901px]:w-161.25"
            role="img"
        >
            {/* Designs to choose from */}
            <PhoneScene
                alt={t('features.editor.alt')}
                className="top-[7.9cqw] left-[51.5cqw] w-[37.2cqw]"
                screen={invitationTop('wedding', locale)}
                sizes="(min-width: 901px) 240px, 37vw"
            >
                <EditorThemeSheet locale={locale} t={t} />
            </PhoneScene>
            {/* The invitation being edited */}
            <PhoneScene
                alt={t('hero.weddingAlt')}
                className="top-[.8cqw] left-[28.4cqw] w-[38.9cqw]"
                screen={siteScreen('invitation-editor', locale)}
                sizes={FRONT_SIZES}
            >
                <Loop aria-hidden="true" className="absolute inset-0" move={EDITOR.otherDesign}>
                    <ProtectedImage
                        fill
                        alt={t('hero.weddingAlt')}
                        className="object-cover object-top"
                        sizes={FRONT_SIZES}
                        src={invitationTop('wedding-dark', locale).src}
                    />
                </Loop>
            </PhoneScene>
            {/* Lettering styles and tools */}
            <EditorTools t={t} />
        </SiteMotion>
    );
}

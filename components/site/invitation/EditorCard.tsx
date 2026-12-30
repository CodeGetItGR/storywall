import { EditorPicture } from '@/components/site/invitation/EditorPicture';
import { FEATURE_CARD, FEATURE_TEXT, FeatureHead } from '@/components/site/invitation/FeatureCard';
import type { InvitationText } from '@/components/site/invitation/richText';
import type { Locale } from '@/i18n/config';
import { cn } from '@/lib/utils';

export function EditorCard({ locale, t }: { locale: Locale; t: InvitationText }) {
    return (
        <article
            className={cn(
                FEATURE_CARD,
                'bg-[linear-gradient(120deg,#c9ecdc_0%,#e3f5ec_45%,#f8fbe0_100%)] pb-0 min-[901px]:col-span-7 min-[901px]:row-span-2 min-[901px]:min-h-135',
            )}
        >
            <FeatureHead icon="look" title={t('features.editor.title')} />
            <p className={FEATURE_TEXT}>{t('features.editor.text')}</p>
            <EditorPicture locale={locale} t={t} />
        </article>
    );
}

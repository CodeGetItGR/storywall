import { ICON_HOVER } from '@/components/site/invitation/FeatureCard';
import { FeatureIcon, type FeatureIconName } from '@/components/site/invitation/featureIcons';
import type { InvitationText } from '@/components/site/invitation/richText';
import { ScrollRow } from '@/components/site/shared/ScrollRow';
import { SITE_SERIF } from '@/components/site/shared/siteStyles';
import { INVITATION_SECTION } from '@/lib/site/invitationPage';
import { cn } from '@/lib/utils';

type SmallFeature = { color: string; icon: FeatureIconName; isTall?: boolean; key: string; wide?: boolean };

export const FIRST_FEATURES: SmallFeature[] = [
    { key: 'schedule', icon: 'clock', color: '#3b8fd9', isTall: true, wide: true },
    { key: 'countdown', icon: 'calendar', color: '#8b6ad6', isTall: true },
    { key: 'photos', icon: 'photo', color: '#d9558f', wide: true },
    { key: 'gifts', icon: 'gift', color: '#2f9e6e', wide: true },
    { key: 'dressCode', icon: 'shirt', color: '#e0a030' },
    { key: 'stay', icon: 'bed', color: '#1ea7a0' },
    { key: 'venues', icon: 'map', color: '#e8615f' },
];

export const MORE_FEATURES: SmallFeature[] = [
    { key: 'live', icon: 'refresh', color: '#1ea7a0' },
    { key: 'stats', icon: 'chart', color: '#3b8fd9', wide: true },
    { key: 'story', icon: 'heart', color: '#d9558f' },
    { key: 'questions', icon: 'question', color: '#8b6ad6', wide: true },
    { key: 'contact', icon: 'phone', color: '#2f9e6e' },
];

// Small cards between the large ones. On a phone they are a row to swipe, with room under them for its
// scrollbar.
export function SmallFeatures({ features, t }: { features: SmallFeature[]; t: InvitationText }) {
    return (
        <ScrollRow
            className="relative col-span-2 mt-2.5 flex snap-x snap-proximity gap-2.5 overflow-x-auto pt-0.5 pb-5 min-[901px]:contents"
            labelledBy={INVITATION_SECTION.features}
        >
            {features.map(({ color, icon, isTall, key, wide }) => (
                <li
                    className={cn(
                        'group/card shrink-0 basis-[44%] snap-start rounded-[22px] bg-[linear-gradient(160deg,#fdeee4,#fff6ef)] px-4 pt-4.5 pb-4 min-[901px]:rounded-[28px] min-[901px]:px-3.5 min-[901px]:pt-6.25 min-[901px]:pb-5.75 min-[1040px]:px-6.25',
                        wide ? 'min-[901px]:col-span-3' : 'min-[901px]:col-span-2',
                        // Beside the editor card: with the RSVP card above them, as tall as it.
                        isTall && 'min-[901px]:min-h-56',
                    )}
                    key={key}
                >
                    <span
                        className={cn('mb-2.5 grid size-9.5 place-items-center rounded-[12px] bg-white min-[901px]:mb-3', ICON_HOVER)}
                        style={{ color }}
                    >
                        <FeatureIcon className="size-4.75" name={icon} />
                    </span>
                    <h3
                        className={cn(
                            SITE_SERIF,
                            'text-[17px] leading-[1.15] font-bold min-[901px]:text-[16px] min-[901px]:leading-[1.12] min-[1040px]:text-[18px]',
                        )}
                    >
                        {t(`features.small.${key}.title`)}
                    </h3>
                    <p className="mt-1.5 text-[14px] leading-[1.35] text-[#555] min-[901px]:mt-2 min-[901px]:leading-[1.45]">
                        {t(`features.small.${key}.text`)}
                    </p>
                </li>
            ))}
        </ScrollRow>
    );
}

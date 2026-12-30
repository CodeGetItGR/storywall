import type { InvitationText } from '@/components/site/invitation/richText';
import { Loop } from '@/components/site/shared/motion/Loop';
import { SiteMotion } from '@/components/site/shared/motion/SiteMotion';
import { SitePhone } from '@/components/site/shared/SitePhone';
import type { Locale } from '@/i18n/config';
import { invitationTop } from '@/lib/site/invitationTops';
import { heroFloat } from '@/lib/site/motion/invitation';

// left, top and width in percent of the picture; shape is the drawing's own, so its box never changes.
const ICONS = [
    { name: 'questions', left: 77.4, top: 90.82, width: 8.94, shape: '170/176', seconds: 6.2, head: 0 },
    { name: 'photo', left: 0, top: 58.95, width: 11.06, shape: '209/195', seconds: 7.1, head: 0.9 },
    { name: 'place', left: 87.4, top: 5.72, width: 6.25, shape: '118/134', seconds: 5.6, head: 1.8 },
    { name: 'gift', left: 89.33, top: 30.74, width: 8.46, shape: '160/166', seconds: 6.8, head: 2.7 },
    { name: 'time', left: 87.6, top: 45.74, width: 7.31, shape: '138/152', seconds: 7.6, head: 3.6 },
    { name: 'album', left: 89.62, top: 63.92, width: 10.29, shape: '195/194', seconds: 6.4, head: 4.5 },
    { name: 'camera', left: 54.81, top: 92.78, width: 6.83, shape: '130/117', seconds: 5.9, head: 5.4 },
    { name: 'date', left: 61.73, top: 0, width: 7.31, shape: '138/147', seconds: 7.3, head: 6.3 },
    { name: 'drinks', left: 4.71, top: 74.88, width: 6.92, shape: '132/167', seconds: 6.6, head: 7.2 },
    { name: 'church', left: 4.04, top: 39.74, width: 8.37, shape: '159/179', seconds: 7, head: 8.1 },
    { name: 'rsvp', left: 1.06, top: 14.34, width: 9.71, shape: '184/193', seconds: 6, head: 9 },
];

export function HeroPhones({ locale, t }: { locale: Locale; t: InvitationText }) {
    return (
        <SiteMotion className="pointer-events-none relative mx-auto mt-6 mb-3 aspect-[1040/1067] w-[calc(100%-48px)] max-w-105 min-[901px]:absolute min-[901px]:top-13.5 min-[901px]:-right-7.25 min-[901px]:m-0 min-[901px]:w-[min(560px,54vw)] min-[901px]:max-w-none">
            {/* Drawings around the phones: decoration */}
            {ICONS.map(({ head, left, name, seconds, shape, top, width }) => (
                <Loop
                    aria-hidden="true"
                    className="absolute bg-contain bg-center bg-no-repeat"
                    key={name}
                    move={heroFloat(seconds, head)}
                    style={{
                        aspectRatio: shape,
                        backgroundImage: `url(/site/invitation/icon-${name}.webp)`,
                        left: `${left}%`,
                        top: `${top}%`,
                        width: `${width}%`,
                    }}
                />
            ))}
            {/* Baptism, behind */}
            <SitePhone
                priority
                alt={t('hero.baptismAlt')}
                className="absolute top-[9.05%] left-[47.9%] w-[40.7%]"
                screen={invitationTop('baptism', locale)}
                sizes="(min-width: 901px) 228px, 41vw"
            />
            {/* Wedding, in front */}
            <SitePhone
                priority
                alt={t('hero.weddingAlt')}
                className="absolute top-[4.7%] left-[14.6%] w-[44%]"
                screen={invitationTop('wedding-dark', locale)}
                sizes="(min-width: 901px) 246px, 44vw"
            />
        </SiteMotion>
    );
}

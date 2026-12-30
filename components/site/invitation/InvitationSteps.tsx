import { INVITATION_RICH, type InvitationText } from '@/components/site/invitation/richText';
import { SiteGradient } from '@/components/site/shared/SiteSectionHead';
import { SITE_SERIF, SITE_WRAP } from '@/components/site/shared/siteStyles';
import { landingSectionAttributes } from '@/lib/landingTracking';
import { cn } from '@/lib/utils';

const STEPS = ['choose', 'create', 'share'];

export function InvitationSteps({ t }: { t: InvitationText }) {
    return (
        <section
            {...landingSectionAttributes('how_it_works')}
            className={cn(
                SITE_WRAP,
                'grid gap-4 px-5 pt-17.5 pb-2.5 min-[901px]:grid-cols-[200px_72px_repeat(3,minmax(0,1fr))] min-[901px]:items-center min-[901px]:gap-0 min-[901px]:pt-19.5 min-[901px]:pr-0 min-[901px]:pb-7.5 min-[901px]:pl-12',
            )}
        >
            {/* Heading */}
            <div>
                <p className="mb-1.5 text-[11px] uppercase">{t('steps.eyebrow')}</p>
                <h2 className={cn(SITE_SERIF, 'text-[28px] leading-[1.05] font-normal')}>
                    <SiteGradient>{t.rich('steps.heading', INVITATION_RICH)}</SiteGradient>
                </h2>
            </div>
            <svg aria-hidden="true" className="h-3.5 w-11 max-[900px]:hidden" fill="none" viewBox="0 0 44 14">
                <defs>
                    <linearGradient gradientUnits="userSpaceOnUse" id="invitation-steps-arrow" x1="0" x2="44" y1="0" y2="0">
                        <stop offset="0" stopColor="#f26c6e" />
                        <stop offset="1" stopColor="#ffb347" />
                    </linearGradient>
                </defs>
                <path
                    d="M1 7h40M35 1.5L41.5 7 35 12.5"
                    stroke="url(#invitation-steps-arrow)"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth="2"
                />
            </svg>
            {/* Steps */}
            {STEPS.map((step, index) => (
                <div
                    className={cn(
                        'border-t border-[#f3dfcf] pt-3.5 min-[901px]:min-h-24 min-[901px]:border-t-0 min-[901px]:px-5 min-[901px]:pt-0',
                        index > 0 && 'min-[901px]:border-l',
                    )}
                    key={step}
                >
                    <p className="text-[12px] text-[#f19b86]">0{index + 1}</p>
                    <h3 className={cn(SITE_SERIF, 'my-1 text-[20px] leading-[1.2] font-normal')}>{t(`steps.items.${step}.title`)}</h3>
                    <p className="text-[12.5px] leading-[1.4]">{t.rich(`steps.items.${step}.text`, INVITATION_RICH)}</p>
                </div>
            ))}
        </section>
    );
}

import { InvitationMarquee } from '@/components/site/invitation/InvitationMarquee';
import type { InvitationText } from '@/components/site/invitation/richText';
import { SITE_FOCUS, SITE_SERIF } from '@/components/site/shared/siteStyles';
import type { MarqueeItem } from '@/lib/site/invitationPage';
import { cn } from '@/lib/utils';

type HeroStripProps = { items: MarqueeItem[]; t: InvitationText };

// The white strip on the hero's edge: event types and what the invitation does, in turn.
export function HeroStrip({ items, t }: HeroStripProps) {
    return (
        <div className="absolute -bottom-6.25 left-1/2 z-2 h-12.5 w-[min(898px,100%-40px)] -translate-x-1/2 rounded-full bg-white px-2 shadow-[0_22px_34px_-18px_rgba(60,40,20,.28),0_2px_6px_rgba(0,0,0,.04)] min-[601px]:-bottom-7.5 min-[601px]:h-14.5">
            <section aria-label={t('marquee.label')} className="h-full">
                <InvitationMarquee
                    pausesOnHover
                    className="h-full [mask-image:linear-gradient(90deg,transparent_0,#000_7%,#000_93%,transparent_100%)]"
                    copy={<StripItems isCopy items={items} t={t} />}
                    seconds={48}
                >
                    <StripItems items={items} t={t} />
                </InvitationMarquee>
            </section>
        </div>
    );
}

function StripItems({ isCopy = false, items, t }: HeroStripProps & { isCopy?: boolean }) {
    const occasion = 'text-[14.5px] leading-none font-bold uppercase';

    return (
        <ul className="flex h-full items-center whitespace-nowrap">
            {items.map(({ href, key, kind }) => (
                <li className="flex items-center" key={key}>
                    {kind === 'feature' && (
                        <span className={cn(SITE_SERIF, 'text-[16px] leading-none text-[#e8615f] italic')}>{t(`marquee.${key}`)}</span>
                    )}
                    {kind === 'occasion' && href && (
                        <a className={cn(occasion, SITE_FOCUS, 'hover:text-[#f26c6e]')} href={href} tabIndex={isCopy ? -1 : undefined}>
                            {t(`marquee.${key}`)}
                        </a>
                    )}
                    {kind === 'occasion' && !href && <span className={occasion}>{t(`marquee.${key}`)}</span>}
                    <svg aria-hidden="true" className="mx-5.5 size-3 shrink-0" fill="#f6b199" viewBox="0 0 24 24">
                        <path d="M12 2l2.4 7.6L22 12l-7.6 2.4L12 22l-2.4-7.6L2 12l7.6-2.4z" />
                    </svg>
                </li>
            ))}
        </ul>
    );
}

import type { InvitationText } from '@/components/site/invitation/richText';
import { SITE_FOCUS, SITE_SERIF } from '@/components/site/shared/siteStyles';
import { landingClickAttributes } from '@/lib/landingTracking';
import { routes } from '@/lib/routes';
import type { SiteBundle } from '@/lib/site/prices';
import { cn } from '@/lib/utils';

// All four products in one package, at its real price.
export function ExtrasBundle({ bundle, t }: { bundle: SiteBundle; t: InvitationText }) {
    const { before, now, saving } = bundle;

    return (
        <>
            <span
                aria-hidden="true"
                className="relative z-2 mx-auto mt-5.5 -mb-10.25 grid size-8.5 place-items-center rounded-full bg-[linear-gradient(135deg,#14B8A6,#5EEAD4)] text-[24px] leading-none text-white shadow-[0_0_0_5px_#fff]"
            >
                =
            </span>
            <div className="mt-6 rounded-[26px] bg-[linear-gradient(90deg,#f26c6e,#ffb347)] p-0.5 text-left shadow-[0_16px_40px_rgba(242,108,110,.18)]">
                <div className="flex flex-wrap items-center gap-7 rounded-[24px] bg-[linear-gradient(110deg,#fff6f1_0%,#fffaf0_100%)] p-5.5 min-[901px]:px-7.5 min-[901px]:py-6.5">
                    {/* What it holds */}
                    <div className="flex min-w-0 flex-[1_1_380px] flex-col gap-2">
                        <p className="self-start rounded-full bg-[linear-gradient(90deg,#f26c6e,#ffb347)] px-3.5 py-1.75 text-[12px] leading-none font-bold tracking-[.12em] text-white uppercase">
                            <span aria-hidden="true">★ </span>
                            {t('extras.bundle.badge')}
                        </p>
                        <h3 className={cn(SITE_SERIF, 'mt-1 text-[28px] leading-[1.15] font-bold')}>{t('extras.bundle.heading')}</h3>
                        <p className="text-[16px] leading-[1.45] text-[#555]">{t('extras.bundle.text')}</p>
                    </div>
                    {/* Price */}
                    <div className="flex flex-wrap items-center gap-6">
                        <p className="flex flex-col items-end gap-1">
                            {before && <s className="text-[17px] leading-[1.5] text-[#767676]">{before}</s>}
                            <span className={cn(SITE_SERIF, 'text-[20px] leading-none text-[#555]')}>
                                {now.from && `${t('price.from')} `}
                                <b className="text-[46px] text-[#141414]">{now.label}</b>
                            </span>
                            {saving && (
                                <span className="rounded-[8px] bg-[#e6f6ef] px-2.5 py-1.25 text-[14px] leading-none font-bold text-[#23804a]">
                                    {t('extras.bundle.saving', { amount: saving })}
                                </span>
                            )}
                        </p>
                        <a
                            className={cn(
                                'inline-flex min-h-13 items-center gap-1 rounded-full bg-[#141414] px-6.5 text-[16px] font-semibold whitespace-nowrap text-white hover:underline',
                                SITE_FOCUS,
                            )}
                            href={routes.events.new({ product: 'ALL' })}
                            {...landingClickAttributes({ event: 'plan', plan: 'ALL' })}
                        >
                            {t('extras.bundle.get')} <span aria-hidden="true">›</span>
                        </a>
                    </div>
                </div>
            </div>
        </>
    );
}

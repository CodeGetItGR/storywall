import { useTranslations } from 'next-intl';
import type { MouseEventHandler } from 'react';

import { SHOWCASE_LOOKS } from '@/components/site/shared/showcaseLooks';
import { SITE_FOCUS } from '@/components/site/shared/siteStyles';
import { useSitePickedInView } from '@/hooks/useSitePickedInView';
import type { ShowcaseOccasion } from '@/lib/site/showcase';
import { cn } from '@/lib/utils';

type ShowcaseOccasionsProps = {
    className?: string;
    occasions: readonly ShowcaseOccasion[];
    onPick: MouseEventHandler<HTMLButtonElement>;
    pickedIndex: number;
};

// One button per event type: a column on a computer, a row that scrolls sideways on a phone.
export function ShowcaseOccasions({ className, occasions, onPick, pickedIndex }: ShowcaseOccasionsProps) {
    const t = useTranslations('SiteShared.showcase');
    const { listRef } = useSitePickedInView<HTMLDivElement>(pickedIndex);

    return (
        <div
            aria-label={t('occasionsLabel')}
            className={cn(
                'relative -mx-4 flex w-[calc(100%+32px)] scroll-px-4 [scrollbar-width:none] gap-2 overflow-x-auto scroll-smooth px-4 pt-1 pb-1.5 motion-reduce:scroll-auto min-[601px]:mx-0 min-[601px]:w-auto min-[601px]:flex-wrap min-[601px]:justify-center min-[601px]:gap-3.75 min-[601px]:overflow-visible min-[601px]:p-0 min-[601px]:pt-0.5 min-[901px]:flex-col min-[901px]:justify-start [&::-webkit-scrollbar]:hidden',
                className,
            )}
            ref={listRef}
            role="group"
        >
            {occasions.map(({ eventType }, index) => {
                const { background, photo } = SHOWCASE_LOOKS[eventType];
                const isPicked = index === pickedIndex;
                return (
                    <button
                        aria-pressed={isPicked}
                        className={cn(
                            SITE_FOCUS,
                            'relative flex h-10.5 shrink-0 cursor-pointer items-center justify-end overflow-hidden rounded-full pr-3.5 text-right text-[12px] leading-none font-bold uppercase transition-[translate,box-shadow] duration-300 motion-reduce:transition-none min-[601px]:h-13.25 min-[601px]:w-51.25 min-[601px]:px-4.5 min-[601px]:text-[14.5px]',
                            photo ? 'pl-14.5' : 'pl-3.5',
                            isPicked
                                ? 'shadow-[0_0_0_2px_#fff,0_0_0_4px_#f2a07c] min-[601px]:shadow-[0_0_0_2px_#f2a07c] min-[901px]:translate-x-8.5 min-[901px]:shadow-[0_14px_26px_-16px_rgba(60,40,20,.45)]'
                                : 'min-[601px]:hover:translate-x-2',
                        )}
                        data-index={index}
                        key={eventType}
                        style={{ background }}
                        type="button"
                        onClick={onPick}
                    >
                        {photo && (
                            <span
                                aria-hidden="true"
                                className="absolute inset-y-0 left-0 w-14 [mask-image:linear-gradient(90deg,#000_35%,transparent)] bg-cover bg-center min-[601px]:w-[62%]"
                                style={{ backgroundImage: `url(${photo})` }}
                            />
                        )}
                        <span className="relative">{t(`occasions.${eventType}`)}</span>
                    </button>
                );
            })}
        </div>
    );
}

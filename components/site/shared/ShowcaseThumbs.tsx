import { useTranslations } from 'next-intl';
import { type MouseEventHandler, useCallback } from 'react';

import { ShowcasePicture } from '@/components/site/shared/ShowcasePicture';
import { SITE_FOCUS } from '@/components/site/shared/siteStyles';
import { useSitePickedInView } from '@/hooks/useSitePickedInView';
import type { InvitationThemeCardDto } from '@/lib/invitation/themeCatalogue';
import { cn } from '@/lib/utils';

// How many small designs the column shows at once.
const VISIBLE_THUMBS = 4;

type ShowcaseThumbsProps = {
    className?: string;
    // The visitor asked for more designs.
    onMore: () => void;
    onPick: MouseEventHandler<HTMLButtonElement>;
    pickedIndex: number;
    themes: readonly InvitationThemeCardDto[];
};

export function ShowcaseThumbs({ className, onMore, onPick, pickedIndex, themes }: ShowcaseThumbsProps) {
    const t = useTranslations('SiteShared.showcase');
    const { listRef, scrollOn } = useSitePickedInView<HTMLUListElement>(pickedIndex);
    const handleMoreClick = useCallback(() => {
        onMore();
        scrollOn();
    }, [onMore, scrollOn]);

    return (
        <div className={cn('flex w-full flex-col items-center', className)}>
            {/* The designs: a row on a phone, a column on a computer. The padding leaves room for the picked
                one's ring and the row's scrollbar. The column has the arrow under it instead of a scrollbar. */}
            <ul
                className="relative flex w-full gap-2 overflow-x-auto scroll-smooth px-1 pt-1.25 pb-4 motion-reduce:scroll-auto min-[601px]:flex-wrap min-[601px]:justify-center min-[601px]:gap-2.25 min-[601px]:overflow-visible min-[601px]:pb-1.25 min-[901px]:-mt-1.25 min-[901px]:h-132.25 min-[901px]:w-41 min-[901px]:[scrollbar-width:none]! min-[901px]:flex-col min-[901px]:flex-nowrap min-[901px]:justify-start min-[901px]:overflow-y-auto min-[901px]:px-1.25 min-[901px]:[&::-webkit-scrollbar]:hidden"
                ref={listRef}
            >
                {themes.map((theme, index) => (
                    <li className="shrink-0 first:ml-auto last:mr-auto min-[601px]:first:ml-0 min-[601px]:last:mr-0" key={theme.slug}>
                        <button
                            aria-pressed={index === pickedIndex}
                            className={cn(
                                SITE_FOCUS,
                                'relative block h-18.5 w-22.5 cursor-pointer overflow-hidden rounded-[12px] transition-transform duration-200 hover:scale-103 motion-reduce:transition-none min-[601px]:h-30.5 min-[601px]:w-38.5 min-[601px]:rounded-[18px]',
                                index === pickedIndex
                                    ? 'shadow-[0_0_0_2px_#fff,0_0_0_4px_#f2a07c] min-[601px]:shadow-[0_0_0_3px_#fff,0_0_0_5px_#f2a07c]'
                                    : 'shadow-[0_10px_20px_-14px_rgba(60,40,20,.5)]',
                            )}
                            data-index={index}
                            type="button"
                            onClick={onPick}
                        >
                            <ShowcasePicture
                                alt={t('designLabel', { name: theme.name })}
                                className="object-cover object-[50%_20%]"
                                sizes="(min-width: 601px) 154px, 90px"
                                theme={theme}
                            />
                        </button>
                    </li>
                ))}
            </ul>
            {/* More designs */}
            {themes.length > VISIBLE_THUMBS && (
                <button
                    aria-label={t('more')}
                    className={cn(
                        SITE_FOCUS,
                        'mt-3.5 hidden size-11 cursor-pointer place-items-center text-[#b5b5b5] hover:text-[#141414] min-[901px]:grid',
                    )}
                    type="button"
                    onClick={handleMoreClick}
                >
                    <svg
                        aria-hidden="true"
                        className="h-3.5 w-6.5"
                        fill="none"
                        stroke="currentColor"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth="2.4"
                        viewBox="0 0 26 14"
                    >
                        <path d="M2 2l11 10L24 2" />
                    </svg>
                </button>
            )}
        </div>
    );
}

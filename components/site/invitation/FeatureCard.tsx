import type { ReactNode } from 'react';

import { FeatureIcon, type FeatureIconName } from '@/components/site/invitation/featureIcons';
import { Loop } from '@/components/site/shared/motion/Loop';
import { SITE_SERIF } from '@/components/site/shared/siteStyles';
import { iconShine } from '@/lib/site/motion/invitation';
import { cn } from '@/lib/utils';

export const FEATURE_CARD =
    'group/card relative col-span-2 overflow-hidden rounded-[28px] px-4.5 pt-5 pb-6 shadow-[0_24px_50px_-34px_rgba(120,60,40,.6)] min-[901px]:px-6 min-[901px]:pt-6 min-[901px]:pb-5.5';

export const FEATURE_TEXT = 'mt-2 text-[14px] leading-[1.45] text-[#555]';

// What an icon does when the mouse is on its card.
export const ICON_HOVER =
    'transition-transform duration-350 ease-[cubic-bezier(.34,1.56,.64,1)] group-hover/card:scale-[1.14] group-hover/card:-rotate-8 motion-reduce:transform-none motion-reduce:transition-none';

type FeatureHeadProps = { className?: string; icon: FeatureIconName; shineDelay?: number; title: ReactNode };

// A large card's icon and title.
export function FeatureHead({ className, icon, shineDelay = 0, title }: FeatureHeadProps) {
    return (
        <div className={cn('flex items-center gap-3', className)}>
            <span
                className={cn(
                    'relative grid size-10.5 shrink-0 place-items-center overflow-hidden rounded-full bg-[linear-gradient(135deg,#f26c6e,#ffb347)] text-white',
                    ICON_HOVER,
                )}
            >
                <FeatureIcon className="size-5.25" name={icon} />
                <Loop
                    aria-hidden="true"
                    as="span"
                    className="pointer-events-none absolute -inset-[40%] bg-[linear-gradient(115deg,transparent_40%,rgba(255,255,255,.75)_50%,transparent_60%)]"
                    move={iconShine(shineDelay)}
                />
            </span>
            <h3 className={cn(SITE_SERIF, 'text-[21px] leading-[1.12] font-bold min-[901px]:text-[24px]')}>{title}</h3>
        </div>
    );
}

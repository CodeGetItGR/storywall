'use client';

import { type MouseEvent, type ReactNode, useCallback } from 'react';

import type { QrDayStep } from '@/components/site/qr/QrDayStepItem';
import { QrDaySteps } from '@/components/site/qr/QrDaySteps';
import { SITE_SERIF } from '@/components/site/shared/siteStyles';
import { useQrDay } from '@/hooks/useQrDay';
import { QR_DAY_TABS, type QrDayTab } from '@/lib/site/qr';
import { cn } from '@/lib/utils';

type QrDayTabsProps = {
    // The section's heading, on the panel above the steps.
    heading: ReactNode;
    label: string;
    names: Record<QrDayTab, string>;
    steps: Record<QrDayTab, QrDayStep[]>;
};

const LOOKS: Record<QrDayTab, { colors: string; icon: ReactNode }> = {
    WEDDING: {
        colors: '[--f:#fbdfe8] [--fk:#e2557a]',
        icon: (
            <>
                <circle cx="9" cy="14.5" r="5.7" />
                <circle cx="15.5" cy="14.5" r="5.7" />
                <path d="M7 5.5L9 3h0L11 5.5 9 8z" />
            </>
        ),
    },
    BAPTISM: {
        colors: '[--f:#d6ebfa] [--fk:#2f86c4]',
        icon: (
            <path d="M9 12h.01M15 12h.01M10 16c.5.3 1.2.5 2 .5s1.5-.2 2-.5M19 6.3a9 9 0 0 1 1.8 3.9 2 2 0 0 1 0 3.6 9 9 0 0 1-17.6 0 2 2 0 0 1 0-3.6A9 9 0 0 1 12 3c2 0 3.5 1.1 3.5 2.5s-.9 2.5-2 2.5c-.8 0-1.5-.4-1.5-1" />
        ),
    },
};

// The rounded feet of the open folder tab.
const FEET =
    "before:absolute before:bottom-0 before:-left-3.5 before:size-3.5 before:bg-[radial-gradient(circle_at_0_0,transparent_13.5px,var(--f)_14px)] before:content-[''] after:absolute after:-right-3.5 after:bottom-0 after:size-3.5 after:bg-[radial-gradient(circle_at_100%_0,transparent_13.5px,var(--f)_14px)] after:content-[''] min-[901px]:before:-left-5 min-[901px]:before:size-5 min-[901px]:before:bg-[radial-gradient(circle_at_0_0,transparent_19.5px,var(--f)_20px)] min-[901px]:after:-right-5 min-[901px]:after:size-5 min-[901px]:after:bg-[radial-gradient(circle_at_100%_0,transparent_19.5px,var(--f)_20px)]";

// The day of a wedding and of a baptism, as two folder tabs. The other one comes by itself until the visitor picks.
export function QrDayTabs({ heading, label, names, steps }: QrDayTabsProps) {
    const { sceneRef, tabsRef, current, pick, onTabKeyDown } = useQrDay(QR_DAY_TABS.length);
    const handleTabClick = useCallback((event: MouseEvent<HTMLButtonElement>) => pick(Number(event.currentTarget.dataset.index)), [pick]);

    return (
        <div ref={sceneRef}>
            {/* Tabs */}
            <div aria-label={label} className="relative flex px-12 min-[901px]:px-11" ref={tabsRef} role="tablist" onKeyDown={onTabKeyDown}>
                {QR_DAY_TABS.map((tab, index) => {
                    const isCurrent = index === current;
                    return (
                        <button
                            aria-controls={`day-${tab}`}
                            aria-selected={isCurrent}
                            className={cn(
                                SITE_SERIF,
                                'relative -mr-1.25 flex flex-auto cursor-pointer items-center justify-center gap-1.25 rounded-t-[17px] bg-(--f) px-1 text-[15px] leading-none -outline-offset-5 outline-(--fk) transition-[height,margin,box-shadow] duration-300 ease-[cubic-bezier(.3,1.5,.5,1)] focus-visible:outline-3 motion-reduce:transition-none min-[901px]:-mr-1.75 min-[901px]:flex-none min-[901px]:gap-2.75 min-[901px]:rounded-t-[24px] min-[901px]:px-8.5 min-[901px]:text-[21px]',
                                LOOKS[tab].colors,
                                isCurrent
                                    ? cn('z-5 h-13.75 pb-0.5 min-[901px]:h-17.5 min-[901px]:pb-0', FEET)
                                    : 'z-2 mt-2.25 h-11.5 pb-0.5 shadow-[inset_0_-12px_14px_-12px_rgba(80,45,90,.3)] min-[901px]:mt-3 min-[901px]:h-14.5 min-[901px]:pb-1 min-[901px]:hover:mt-1.5 min-[901px]:hover:h-16',
                            )}
                            data-index={index}
                            id={`day-tab-${tab}`}
                            key={tab}
                            role="tab"
                            tabIndex={isCurrent ? 0 : -1}
                            type="button"
                            onClick={handleTabClick}
                        >
                            <svg
                                aria-hidden="true"
                                className="size-4.5 flex-none fill-none stroke-(--fk) stroke-[1.9] [stroke-linecap:round] [stroke-linejoin:round] min-[901px]:size-6.75"
                                viewBox="0 0 24 24"
                            >
                                {LOOKS[tab].icon}
                            </svg>
                            {names[tab]}
                        </button>
                    );
                })}
            </div>
            <div
                className={cn(
                    'relative z-6 rounded-[22px_22px_30px_30px] bg-(--f) bg-[linear-gradient(180deg,rgba(255,246,234,0)_0%,#fff6ea_100%)] px-3.5 pt-8 pb-6 transition-[background-color] duration-400 min-[901px]:rounded-[36px] min-[901px]:px-7.5 min-[901px]:pt-11.5 min-[901px]:pb-10 min-[901px]:max-[1080px]:px-4.5',
                    LOOKS[QR_DAY_TABS[current]].colors,
                )}
            >
                {heading}
                {/* Steps of the day */}
                <div className="grid">
                    {QR_DAY_TABS.map((tab, index) => (
                        <div
                            aria-labelledby={`day-tab-${tab}`}
                            className={cn(
                                'transition-[opacity,translate,visibility] duration-400 ease-[cubic-bezier(.3,1.3,.5,1)] [grid-area:1/1] motion-reduce:transition-none',
                                index !== current && 'invisible translate-y-3.5 opacity-0',
                            )}
                            id={`day-${tab}`}
                            key={tab}
                            role="tabpanel"
                        >
                            <QrDaySteps isShown={index === current} steps={steps[tab]} tab={tab} />
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
}

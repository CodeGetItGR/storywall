import { useTranslations } from 'next-intl';
import type { MouseEventHandler, ReactNode } from 'react';

import { SITE_FOCUS } from '@/components/site/shared/siteStyles';
import { SHOWCASE_DEVICES, type ShowcaseDevice } from '@/hooks/useSiteShowcase';
import { cn } from '@/lib/utils';

const DRAWINGS: Record<ShowcaseDevice, ReactNode> = {
    phone: (
        <>
            <rect height="21" rx="2" width="10" x="5" y="1.5" />
            <path d="M9 19.5h2" />
        </>
    ),
    tablet: (
        <>
            <rect height="21" rx="2" width="15" x="2.5" y="1.5" />
            <path d="M9 19.5h2" />
        </>
    ),
    laptop: (
        <>
            <rect height="13" rx="1.5" width="20" x="4" y="4" />
            <path d="M1.5 20h25" />
        </>
    ),
};

type ShowcaseDeviceSwitchProps = { className?: string; onPick: MouseEventHandler<HTMLButtonElement>; picked: ShowcaseDevice };

export function ShowcaseDeviceSwitch({ className, onPick, picked }: ShowcaseDeviceSwitchProps) {
    const t = useTranslations('SiteShared.showcase');

    return (
        <div
            aria-label={t('devicesLabel')}
            className={cn(
                'flex w-full max-w-85 gap-1 rounded-[14px] bg-[#f6f1ec] p-1 min-[601px]:mt-6.5 min-[601px]:w-auto min-[601px]:max-w-none min-[601px]:gap-5.5 min-[601px]:bg-transparent min-[601px]:p-0',
                className,
            )}
            role="group"
        >
            {SHOWCASE_DEVICES.map((device) => (
                <button
                    aria-pressed={device === picked}
                    className={cn(
                        SITE_FOCUS,
                        'flex h-9.5 flex-1 cursor-pointer items-center justify-center gap-1.75 rounded-[10px] px-0.5 text-[12px] font-bold uppercase min-[601px]:h-auto min-[601px]:flex-none min-[601px]:py-1.5',
                        device === picked
                            ? 'bg-white text-[#141414] shadow-[0_4px_12px_-6px_rgba(0,0,0,.25)] min-[601px]:bg-transparent min-[601px]:text-[#5f5f5f] min-[601px]:shadow-none'
                            : 'text-[#9a928b] min-[601px]:text-[#c4c4c4]',
                    )}
                    data-device={device}
                    key={device}
                    type="button"
                    onClick={onPick}
                >
                    <svg
                        aria-hidden="true"
                        className={cn('h-5 w-4 min-[601px]:h-6 min-[601px]:w-5', device === 'laptop' && 'min-[601px]:w-7')}
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.5"
                        viewBox={device === 'laptop' ? '0 0 28 24' : '0 0 20 24'}
                    >
                        {DRAWINGS[device]}
                    </svg>
                    {t(`devices.${device}`)}
                </button>
            ))}
        </div>
    );
}

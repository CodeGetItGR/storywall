'use client';

import { useTranslations } from 'next-intl';

import { cn } from '@/lib/utils';

// How far along the host is, over the top of the picture.
export function SetupProgress({ index, count }: { index: number; count: number }) {
    const t = useTranslations('CreateEventPage.wizard');

    return (
        <div
            role="img"
            aria-label={t('stepCounter', { current: index + 1, total: count })}
            className="absolute inset-x-0 top-0 z-10 flex gap-1.5 px-4 pt-[calc(env(safe-area-inset-top,0px)+1.125rem)] pb-2.5"
        >
            {Array.from({ length: count }, (_, step) => (
                // White with a dark edge: the bands under it are light, dark or in between
                <span
                    key={step}
                    className={cn(
                        'h-[5px] flex-1 rounded-full',
                        step <= index
                            ? 'bg-[linear-gradient(120deg,#ff6fa0,#ff7a59_55%,#ffb259)] shadow-[0_0_0_0.5px_rgba(0,0,0,0.07)]'
                            : 'bg-white/70 shadow-[0_0_0_1px_rgba(0,0,0,0.2)]',
                    )}
                />
            ))}
        </div>
    );
}

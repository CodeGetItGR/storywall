'use client';

import { X } from 'lucide-react';
import Image from 'next/image';
import { useTranslations } from 'next-intl';

import { IosInstallGuide } from '@/components/pwa/IosInstallGuide';
import { useInstallBanner } from '@/hooks/useInstallBanner';
import { cn } from '@/lib/utils';

type InstallAppBannerProps = {
    // In the row over the invitation's cover (FeedInvitationTopRow): a pill as tall as the switch beside it, as wide as what
    // it says and never wider than the room the switch leaves. Its name gives way first where that room is small.
    inRow?: boolean;
};

export function InstallAppBanner({ inRow = false }: InstallAppBannerProps) {
    const t = useTranslations('InstallApp');
    const tAlt = useTranslations('ImageAlt');
    const { state, dismiss, install, iosGuideOpen, closeIosGuide } = useInstallBanner();

    if (state === 'hidden') return null;

    return (
        <section className={inRow ? '@container pointer-events-none! min-w-0 flex-1 font-sans *:pointer-events-auto' : 'mt-3 px-4'}>
            {state === 'tip' ? (
                /* Tip */
                <p
                    role="status"
                    className={cn(
                        'rounded-2xl text-ink-muted',
                        inRow ? cn(ON_COVER, 'w-fit max-w-full px-3.5 py-2 text-[12.5px]') : 'bg-surface-muted px-4 py-3 text-sm',
                    )}
                >
                    {t('banner.tip')}
                </p>
            ) : (
                /* Offer */
                <div
                    className={cn(
                        'flex items-center',
                        inRow
                            ? cn(ON_COVER, 'h-9 w-fit max-w-full gap-2 rounded-full p-[3px] pl-1.5')
                            : 'gap-3 rounded-2xl bg-surface-muted py-2 pr-2 pl-3',
                    )}
                >
                    <Image
                        src="/pwa/icon-192.png"
                        alt={tAlt('appIcon')}
                        width={36}
                        height={36}
                        className={cn('shrink-0', inRow ? 'h-6 w-6 rounded-md' : 'h-9 w-9 rounded-lg')}
                        unoptimized
                    />
                    <p
                        className={cn(
                            'font-semibold text-ink',
                            inRow ? 'sr-only text-[12.5px] whitespace-nowrap @min-[20rem]:not-sr-only' : 'min-w-0 flex-1 text-sm',
                        )}
                    >
                        {t('banner.title')}
                    </p>
                    <button
                        type="button"
                        onClick={install}
                        className={cn(
                            'shrink-0 rounded-full font-semibold text-white transition-opacity bg-gradient-brand hover:opacity-90',
                            inRow
                                ? 'relative h-[30px] px-3 text-[12.5px] before:absolute before:inset-x-0 before:-inset-y-[5px]'
                                : 'px-4 py-2 text-sm',
                        )}
                    >
                        {t('install')}
                    </button>
                    <button
                        type="button"
                        onClick={dismiss}
                        aria-label={t('dismiss')}
                        className={cn(
                            'flex shrink-0 items-center justify-center rounded-full text-ink-muted transition-colors hover:bg-background hover:text-ink',
                            inRow ? 'relative h-[30px] w-[30px] before:absolute before:-inset-[5px]' : 'h-9 w-9',
                        )}
                    >
                        <X className="h-4 w-4" aria-hidden="true" />
                    </button>
                </div>
            )}

            <IosInstallGuide open={iosGuideOpen} onCloseAction={closeIosGuide} />
        </section>
    );
}

// White with the switch's shadow on every cover, so its text keeps the app's own colours on a dark theme.
const ON_COVER = 'bg-white shadow-[0_6px_20px_rgba(0,0,0,0.14)] [--ink-muted:var(--color-ink-muted)] [--ink:var(--color-ink)]';

'use client';

import { useTranslations } from 'next-intl';

import { FeedModeSwitch } from '@/components/feed/layout/FeedModeSwitch';

const noop = () => undefined;

// The Invitation | Social Feed switch the host is about to see on the feed, and what it does. Here it is only a picture.
export function SetupSwitchTip({ id }: { id: string }) {
    const t = useTranslations('FeedLayout');

    return (
        <div className="flex flex-col items-center gap-2.5">
            {/* Switch */}
            <div inert aria-hidden="true">
                <FeedModeSwitch mode="invitation" onSelect={noop} />
            </div>

            {/* What it does */}
            <p id={id} className="max-w-[34ch] text-[15px] leading-normal text-balance text-ink-muted">
                {t('modeSwitchTip.body')}
            </p>
        </div>
    );
}

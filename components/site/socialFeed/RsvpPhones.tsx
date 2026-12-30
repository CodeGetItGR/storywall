import { useTranslations } from 'next-intl';

import { SitePhoneFrame } from '@/components/site/shared/SitePhone';
import { RsvpFormPhone } from '@/components/site/socialFeed/RsvpFormPhone';
import { RsvpListPhone } from '@/components/site/socialFeed/RsvpListPhone';
import { RsvpTotalsPhone } from '@/components/site/socialFeed/RsvpTotalsPhone';
import { cn } from '@/lib/utils';

const PHONE = 'absolute w-[33.1cqw]';

// The guest's form, the host's list and the totals, each phone a little lower than the one before.
export function RsvpPhones() {
    const t = useTranslations('SiteSocialFeed.rsvp');

    return (
        <div className="@container absolute bottom-0 left-[1.2cqw] z-2 aspect-[1742/1026] w-[101cqw] min-[901px]:left-[1.8cqw] min-[901px]:w-[63cqw]">
            <SitePhoneFrame className={cn(PHONE, 'top-[19.2cqw] left-[58.2cqw]')}>
                <RsvpTotalsPhone alt={t('totalsAlt')} />
            </SitePhoneFrame>
            <SitePhoneFrame className={cn(PHONE, 'top-[9.2cqw] left-[29.3cqw]')}>
                <RsvpListPhone alt={t('repliesAlt')} />
            </SitePhoneFrame>
            <SitePhoneFrame className={cn(PHONE, 'top-[1.5cqw] left-[.4cqw]')}>
                <RsvpFormPhone alt={t('formAlt')} />
            </SitePhoneFrame>
        </div>
    );
}

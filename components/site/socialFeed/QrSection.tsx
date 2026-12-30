import { useTranslations } from 'next-intl';

import { SiteGradient, SiteSectionHead } from '@/components/site/shared/SiteSectionHead';
import { MoreLine } from '@/components/site/socialFeed/MoreLine';
import { QrWith } from '@/components/site/socialFeed/QrWith';
import { QrWithout } from '@/components/site/socialFeed/QrWithout';
import { SectionName } from '@/components/site/socialFeed/SectionName';

// The QR for photos: what happens to them without StoryWall, and with it. `moreHref`: the QR page, once it is open.
export function QrSection({ moreHref }: { moreHref: string | null }) {
    const t = useTranslations('SiteSocialFeed.qr');

    return (
        <section
            className="mx-auto my-0 w-full px-0 pt-0 pb-16 min-[901px]:w-[min(1048px,100%_-_32px)] min-[901px]:px-0 min-[901px]:pt-2.5 min-[901px]:pb-22.5"
            id="qr"
        >
            {/* Heading */}
            <SiteSectionHead
                className="max-w-235 [&_h2]:text-[34px] [&_h2]:min-[901px]:text-[clamp(34px,4.1vw,50px)]"
                eyebrow={
                    <SectionName icon="scan" iconClassName="[--k2:#ffb08a]">
                        {t('name')}
                    </SectionName>
                }
                size="product"
                title={t.rich('title', { g: (chunks) => <SiteGradient block>{chunks}</SiteGradient> })}
            />
            <QrWithout />
            <QrWith />
            <MoreLine href={moreHref} more={t('more')}>
                {t('included')}
            </MoreLine>
        </section>
    );
}

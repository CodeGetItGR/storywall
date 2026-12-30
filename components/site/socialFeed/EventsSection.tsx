import { useLocale, useTranslations } from 'next-intl';
import type { ReactNode } from 'react';

import { ProtectedImage } from '@/components/common/ProtectedImage';
import { SitePhoneFrame } from '@/components/site/shared/SitePhone';
import { SiteGradient, SiteHeadingParts, SiteSectionHead } from '@/components/site/shared/SiteSectionHead';
import { EventFeed } from '@/components/site/socialFeed/EventFeed';
import { EventReactions } from '@/components/site/socialFeed/EventReactions';
import { EventShapes } from '@/components/site/socialFeed/EventShapes';
import { EventStage } from '@/components/site/socialFeed/EventStage';
import { EventPart } from '@/components/site/socialFeed/EventTurn';
import { EventWords } from '@/components/site/socialFeed/EventWords';
import { FeedImage } from '@/components/site/socialFeed/FeedImage';
import { FeedLoop, FeedScene } from '@/components/site/socialFeed/FeedMotion';
import type { Locale } from '@/i18n/config';
import { siteScreen } from '@/lib/site/screens';
import { EVENT_SAMPLES } from '@/lib/site/socialFeed/eventSamples';
import { cn } from '@/lib/utils';

const BEHIND = 'inset-0 absolute overflow-hidden rounded-[30px] -z-1 min-[901px]:rounded-[36px]';

// The phone's place in the card. It is drawn at full size and shown a little smaller, by scale: Safari's zoom leaves
// lengths in rem as they are.
function PhoneSpot({ children }: { children: ReactNode }) {
    return (
        <div className="relative mt-[30.6px] -mb-27 h-[590.4px] select-none [--shown:.9] min-[901px]:-mt-[87.4px] min-[901px]:-mb-[58.9px] min-[901px]:h-[615.6px] min-[901px]:w-123.5 min-[901px]:[--shown:.95] min-[901px]:max-[1081px]:w-104.5">
            <div className="absolute top-0 left-0 h-[calc(100%/var(--shown))] w-[calc(100%/var(--shown))] origin-top-left scale-(--shown)">
                {children}
            </div>
        </div>
    );
}

// The same feed for four kinds of event. `hrefs`: each one's own page, by event type; null until it is open.
export function EventsSection({ hrefs }: { hrefs: Record<string, string | null> }) {
    const t = useTranslations('SiteSocialFeed.events');
    const bar = siteScreen('feed-bar', useLocale() as Locale);
    const tabs = EVENT_SAMPLES.map(({ chosen, cover, key }) => ({
        chosen,
        key,
        label: t(`items.${key}.tab`),
        picture: (
            <FeedImage
                alt={t(`items.${key}.feed.coverAlt`)}
                className={cn(
                    'absolute inset-1.25 block size-[calc(100%_-_10px)] max-w-full rounded-full object-cover min-[901px]:inset-2 min-[901px]:size-[calc(100%_-_16px)]',
                    cover.inTab,
                )}
                name={cover.name}
                sizes="74px"
            />
        ),
    }));

    return (
        <section
            className="mx-auto my-0 w-full px-0 pt-5 pb-16 min-[901px]:w-[min(1048px,100%_-_32px)] min-[901px]:pt-9 min-[901px]:pb-22.5"
            id="ekdiloseis"
        >
            {/* Heading */}
            <SiteSectionHead
                intro={t('intro')}
                size="product"
                title={
                    <SiteHeadingParts>
                        {t.rich('title', { g: (chunks) => <SiteGradient className="inline-block">{chunks}</SiteGradient> })}
                    </SiteHeadingParts>
                }
            />
            <EventStage label={t('choose')} tabs={tabs}>
                {/* Colours and drifting shapes */}
                {EVENT_SAMPLES.map(({ background, chosen, key, shape }, index) => (
                    <EventPart change="fade" chosen={chosen} className={cn(BEHIND, background)} index={index} key={key}>
                        <EventShapes shape={shape} />
                    </EventPart>
                ))}
                {/* Words */}
                <div className="relative grid min-[901px]:static">
                    {EVENT_SAMPLES.map((event, index) => (
                        <EventPart
                            change="words"
                            chosen={event.chosen}
                            className="flex min-w-0 flex-col px-5.5 py-0 text-center [grid-area:1/1] min-[901px]:block min-[901px]:flex-row min-[901px]:p-0 min-[901px]:text-left"
                            index={index}
                            key={event.key}
                        >
                            <EventWords event={event} href={hrefs[event.eventType] ?? null} />
                        </EventPart>
                    ))}
                </div>
                {/* Phone */}
                <PhoneSpot>
                    <FeedScene
                        className="absolute top-0 left-1/2 -ml-41.75 h-181.25 w-97.25 min-[901px]:left-23.25 min-[901px]:ml-0 min-[901px]:max-[1081px]:left-13.25"
                        phoneRate={1.3}
                        rate={1.15}
                    >
                        <FeedLoop play="PHONE_BUZZ">
                            <SitePhoneFrame className="ml-2 w-79.5">
                                <div className="relative grid size-full overflow-hidden bg-white">
                                    {EVENT_SAMPLES.map((event, index) => (
                                        <EventPart
                                            change="slide"
                                            chosen={event.chosen}
                                            className="h-full min-w-0 overflow-hidden bg-white pt-3 [grid-area:1/1]"
                                            index={index}
                                            key={event.key}
                                        >
                                            <EventFeed event={event} />
                                        </EventPart>
                                    ))}
                                    {/* The app's bar */}
                                    <ProtectedImage
                                        alt={t('feed.menuAlt')}
                                        className="absolute inset-x-0 bottom-0 z-1 h-auto w-full"
                                        loading="lazy"
                                        sizes="300px"
                                        {...bar}
                                    />
                                </div>
                            </SitePhoneFrame>
                        </FeedLoop>
                    </FeedScene>
                    {/* Reactions around it */}
                    {EVENT_SAMPLES.map((event, index) => (
                        <EventPart change="fade" chosen={event.chosen} className="pointer-events-none absolute inset-0" index={index} key={event.key}>
                            <EventReactions event={event} />
                        </EventPart>
                    ))}
                </PhoneSpot>
            </EventStage>
            {/* Other events */}
            <p className="mx-0 mt-35.5 mb-0 px-4 py-0 text-center text-[16.5px] leading-[1.45] text-[#6b625c] min-[901px]:mx-0 min-[901px]:mt-6.5 min-[901px]:mb-0 min-[901px]:py-0 min-[901px]:pr-0 min-[901px]:pl-16 min-[901px]:text-left min-[901px]:text-[17px] min-[901px]:leading-[inherit]">
                {t('other')}
            </p>
        </section>
    );
}

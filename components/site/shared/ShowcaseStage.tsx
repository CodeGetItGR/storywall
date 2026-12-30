'use client';

import { ShowcaseDevice } from '@/components/site/shared/ShowcaseDevice';
import { ShowcaseDeviceSwitch } from '@/components/site/shared/ShowcaseDeviceSwitch';
import { ShowcaseOccasions } from '@/components/site/shared/ShowcaseOccasions';
import { ShowcaseThumbs } from '@/components/site/shared/ShowcaseThumbs';
import { useSiteShowcase } from '@/hooks/useSiteShowcase';
import type { ShowcaseOccasion } from '@/lib/site/showcase';

// The part the visitor plays with. On a phone the device switch comes last, under the small designs.
export function ShowcaseStage({ occasions }: { occasions: readonly ShowcaseOccasion[] }) {
    const { stageRef, device, occasion, occasionIndex, theme, themeIndex, handleOccasionClick, handleThemeClick, handleDeviceClick, stopPlaying } =
        useSiteShowcase(occasions);

    return (
        <div
            className="mx-auto mt-5 flex w-[min(1048px,100%-32px)] flex-col items-center gap-3.5 text-left min-[601px]:mt-11 min-[601px]:gap-6 min-[901px]:grid min-[901px]:grid-cols-[240px_minmax(0,1fr)_154px] min-[901px]:items-start min-[901px]:gap-y-0"
            ref={stageRef}
        >
            {/* Event types */}
            <ShowcaseOccasions className="min-[901px]:row-span-2" occasions={occasions} pickedIndex={occasionIndex} onPick={handleOccasionClick} />
            {/* The picked design */}
            <ShowcaseDevice device={device} theme={theme} />
            {/* The event type's designs */}
            <ShowcaseThumbs
                className="min-[601px]:max-[900px]:order-1 min-[901px]:row-span-2 min-[901px]:-ml-1.25 min-[901px]:w-41"
                key={occasion.eventType}
                pickedIndex={themeIndex}
                themes={occasion.themes}
                onMore={stopPlaying}
                onPick={handleThemeClick}
            />
            {/* Device */}
            <ShowcaseDeviceSwitch
                className="min-[901px]:col-start-2 min-[901px]:row-start-2 min-[901px]:justify-self-center"
                picked={device}
                onPick={handleDeviceClick}
            />
        </div>
    );
}

'use client';

import { ShowcaseAction } from '@/components/site/shared/ShowcaseAction';
import { ShowcaseDevice } from '@/components/site/shared/ShowcaseDevice';
import { ShowcaseDeviceSwitch } from '@/components/site/shared/ShowcaseDeviceSwitch';
import { ShowcaseOccasions } from '@/components/site/shared/ShowcaseOccasions';
import { ShowcaseThumbs } from '@/components/site/shared/ShowcaseThumbs';
import { useSiteShowcase } from '@/hooks/useSiteShowcase';
import type { ShowcaseOccasion } from '@/lib/site/showcase';
import type { TryDesigns } from '@/lib/site/tryDesign';

type ShowcaseStageProps = {
    occasions: readonly ShowcaseOccasion[];
    // null: no design here can be tried, so there is no place for the button either.
    tryDesigns: TryDesigns | null;
};

// The part the visitor plays with. It stops changing at the first touch, mouse or keyboard focus, so its button opens the
// design they saw. On a phone the device switch comes last, under the small designs.
export function ShowcaseStage({ occasions, tryDesigns }: ShowcaseStageProps) {
    const { stageRef, device, occasion, occasionIndex, theme, themeIndex, handleOccasionClick, handleThemeClick, handleDeviceClick, stopPlaying } =
        useSiteShowcase(occasions);

    return (
        <div
            className="mx-auto mt-5 flex w-[min(1048px,100%-32px)] flex-col items-center gap-3.5 text-left min-[601px]:mt-11 min-[601px]:gap-6 min-[901px]:grid min-[901px]:grid-cols-[240px_minmax(0,1fr)_154px] min-[901px]:items-start min-[901px]:gap-y-0"
            ref={stageRef}
            onFocus={stopPlaying}
            onMouseEnter={stopPlaying}
            onPointerDown={stopPlaying}
        >
            {/* Event types */}
            <ShowcaseOccasions className="min-[901px]:row-span-2" occasions={occasions} pickedIndex={occasionIndex} onPick={handleOccasionClick} />
            {/* The picked design */}
            <ShowcaseDevice device={device} theme={theme}>
                {/* Try it */}
                {tryDesigns && <ShowcaseAction price={tryDesigns[occasion.eventType]} theme={theme} />}
            </ShowcaseDevice>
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

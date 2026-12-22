import type { ComponentType } from 'react';

import { ExtrasStep } from '@/components/feed/setup/steps/ExtrasStep';
import { NamesStep } from '@/components/feed/setup/steps/NamesStep';
import { PhotoStep } from '@/components/feed/setup/steps/PhotoStep';
import { PlaceStep } from '@/components/feed/setup/steps/PlaceStep';
import { TextStep } from '@/components/feed/setup/steps/TextStep';
import type { SetupStepId } from '@/lib/invitationSetup/config';
import type { SetupFormProps } from '@/lib/invitationSetup/forms';

// What each step of the setup wizard draws under its title.
export const SETUP_STEPS: Record<SetupStepId, { icon: string; Step: ComponentType<SetupFormProps> }> = {
    names: { icon: '/icons/sections/coupleNames.svg', Step: NamesStep },
    place: { icon: '/icons/sections/locations.svg', Step: PlaceStep },
    photo: { icon: '/icons/sections/photo.svg', Step: PhotoStep },
    text: { icon: '/icons/sections/invitation.svg', Step: TextStep },
    extras: { icon: '/icons/sections/program.svg', Step: ExtrasStep },
};

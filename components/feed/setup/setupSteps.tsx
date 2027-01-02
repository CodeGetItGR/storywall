import type { ComponentType } from 'react';

import { ExtrasStep } from '@/components/feed/setup/steps/ExtrasStep';
import { GraduatesStep } from '@/components/feed/setup/steps/GraduatesStep';
import { NamesStep } from '@/components/feed/setup/steps/NamesStep';
import { PartnerStep } from '@/components/feed/setup/steps/PartnerStep';
import { PhotoStep } from '@/components/feed/setup/steps/PhotoStep';
import { PlaceStep } from '@/components/feed/setup/steps/PlaceStep';
import { RoleStep } from '@/components/feed/setup/steps/RoleStep';
import { TextStep } from '@/components/feed/setup/steps/TextStep';
import type { SetupStepId } from '@/lib/invitationSetup/config';
import type { SetupFormProps } from '@/lib/invitationSetup/forms';

// What each step of the setup wizard draws under its title.
export const SETUP_STEPS: Record<SetupStepId, { icon: string; Step: ComponentType<SetupFormProps> }> = {
    role: { icon: '/icons/person.svg', Step: RoleStep },
    names: { icon: '/icons/sections/coupleNames.svg', Step: NamesStep },
    place: { icon: '/icons/sections/locations.svg', Step: PlaceStep },
    photo: { icon: '/icons/sections/photo.svg', Step: PhotoStep },
    graduates: { icon: '/icons/sections/graduates.svg', Step: GraduatesStep },
    text: { icon: '/icons/sections/invitation.svg', Step: TextStep },
    extras: { icon: '/icons/sections/program.svg', Step: ExtrasStep },
    partner: { icon: '/icons/modules/vendors.svg', Step: PartnerStep },
};

// The first step's icon says whose name it is; the couple's by default.
const NAMES_ICONS: Record<string, string> = {
    BAPTISM: '/icons/sections/baby.svg',
    BIRTHDAY: '/icons/balloon.svg',
    BABY_SHOWER: '/icons/sections/baby.svg',
    GENDER_REVEAL: '/icons/sections/feedHeOrShe.svg',
    GRADUATION: '/icons/sections/graduates.svg',
};

export function setupStepIcon(step: SetupStepId, eventType: string): string {
    return (step === 'names' && NAMES_ICONS[eventType]) || SETUP_STEPS[step].icon;
}

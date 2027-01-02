'use client';

import { useTranslations } from 'next-intl';
import { useCallback, useId, useMemo } from 'react';

import { SetupChoices } from '@/components/feed/setup/SetupChoices';
import { SetupField } from '@/components/feed/setup/SetupFields';
import { SetupPhotoButton } from '@/components/feed/setup/SetupPhotoButton';
import { FORM_STACK } from '@/components/feed/setup/setupStyles';
import { type SetupPerson, useInvitationSetupCouple } from '@/hooks/useInvitationSetupCouple';
import { useInvitationSetupPersonPhoto } from '@/hooks/useInvitationSetupPersonPhoto';
import { usePhotoProblemText } from '@/hooks/usePhotoProblemText';
import type { SetupFormProps } from '@/lib/invitationSetup/forms';
import type { PartnerHeading } from '@/lib/invitationSetup/sectionEdits';

// Each of the two: bride or groom, a photo, and their parents, a field each. Their names are the ones from the first step.
export function CoupleForm({ wizard }: SetupFormProps) {
    const couple = useInvitationSetupCouple(wizard);

    return (
        <div className="flex flex-col gap-8">
            {couple.people.map((person) => (
                <Person key={person.partner} wizard={wizard} person={person} couple={couple} />
            ))}
        </div>
    );
}

type PersonProps = SetupFormProps & { person: SetupPerson; couple: ReturnType<typeof useInvitationSetupCouple> };

function Person({ wizard, person: { partner, name, heading, parents }, couple: { headings, setHeading, setParents } }: PersonProps) {
    const t = useTranslations('SectionStart.text');
    const titleId = useId();
    const choices = useMemo(
        () => [
            { value: 'bride' as const, label: headings.bride },
            { value: 'groom' as const, label: headings.groom },
        ],
        [headings.bride, headings.groom],
    );
    const pickHeading = useCallback((value: PartnerHeading) => setHeading(partner, value), [partner, setHeading]);
    const [dad, mom] = parents;
    const typeDad = useCallback((value: string) => setParents(partner, [value, mom]), [mom, partner, setParents]);
    const typeMom = useCallback((value: string) => setParents(partner, [dad, value]), [dad, partner, setParents]);
    const familyNames = { group: name, part: `${partner}.familyNames`, maxLength: 140 };

    return (
        <div role="group" aria-labelledby={titleId} className={FORM_STACK}>
            {/* Bride or groom, and the name */}
            <div>
                <SetupChoices label={name} choices={choices} value={heading} onPick={pickHeading} />
                <p id={titleId} className="mt-2.5 font-editorial text-2xl leading-tight wrap-anywhere text-ink">
                    {name}
                </p>
            </div>
            {/* Photo */}
            <PersonPhoto wizard={wizard} partner={partner} name={name} />
            {/* Parents */}
            <SetupField {...familyNames} label={t('dad')} value={dad} onChange={typeDad} />
            <SetupField {...familyNames} label={t('mom')} value={mom} onChange={typeMom} />
        </div>
    );
}

function PersonPhoto({ wizard, partner, name }: SetupFormProps & Pick<SetupPerson, 'partner' | 'name'>) {
    const t = useTranslations('Vendors.credit');
    const tPhotos = useTranslations('InvitationEditor.photos');
    const describe = usePhotoProblemText();
    const photo = useInvitationSetupPersonPhoto(wizard, partner);

    return (
        <SetupPhotoButton
            text={tPhotos(photo.uploading ? 'uploading' : photo.hasPhoto ? 'change' : 'empty')}
            label={photo.hasPhoto ? undefined : t('photo', { name })}
            problem={photo.problem && describe(photo.problem)}
            disabled={photo.uploading}
            onPick={photo.pick}
        />
    );
}

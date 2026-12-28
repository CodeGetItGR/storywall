'use client';

import { useCallback, useRef } from 'react';

import type { InvitationSetupWizard } from '@/hooks/useInvitationSetupWizard';
import { extraFormSection } from '@/lib/invitationSetup/extras';
import { joinParents, type ParentNames, splitParents } from '@/lib/invitationSetup/parentNames';
import { editSection, type PartnerHeading, partnerHeading, setPartnerHeading, type SetupPartner } from '@/lib/invitationSetup/sectionEdits';

// The couple's section in the wizard: who is the bride and who the groom, and the parents of each.
export function useInvitationSetupCouple({ draft, typedParents, setTypedParents }: InvitationSetupWizard) {
    const { store, document, values, context } = draft;
    const { copy } = context;
    const section = extraFormSection(document, 'coupleProfiles');
    const sectionId = section?.id ?? '';
    // The ones the host has said it of: the other's tap leaves them, so both can be the same.
    const said = useRef(new Set<SetupPartner>());

    const people = (['partnerA', 'partnerB'] as const).map((partner, index) => {
        const { role = '', familyNames = '' } = section?.data[partner] ?? {};
        const typed = typedParents[partner];
        return {
            partner,
            name: values.names[index].trim() || role.trim(),
            heading: partnerHeading(role, copy),
            // As typed here, unless the invitation has something else by now.
            parents: typed && joinParents(typed) === familyNames ? typed : splitParents(familyNames),
        };
    });
    const setHeading = useCallback(
        (partner: SetupPartner, heading: PartnerHeading) => {
            said.current.add(partner);
            const other = partner === 'partnerA' ? 'partnerB' : 'partnerA';
            store.getState().sync(setPartnerHeading(sectionId, partner, heading, copy, !said.current.has(other)));
        },
        [copy, sectionId, store],
    );
    const setParents = useCallback(
        (partner: SetupPartner, names: ParentNames) => {
            setTypedParents((typed) => ({ ...typed, [partner]: names }));
            store.getState().sync(
                editSection(sectionId, 'coupleProfiles', ({ data }) => {
                    data[partner].familyNames = joinParents(names);
                }),
            );
        },
        [sectionId, setTypedParents, store],
    );

    return { people, headings: { bride: copy('bride'), groom: copy('groom') }, setHeading, setParents };
}

export type SetupPerson = ReturnType<typeof useInvitationSetupCouple>['people'][number];

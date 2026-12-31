'use client';

import { useTranslations } from 'next-intl';
import { useCallback, useState } from 'react';

import { SetupField } from '@/components/feed/setup/SetupFields';
import { useInvitationSetupSection } from '@/hooks/useInvitationSetupSection';
import { hasContactEach } from '@/lib/invitationSetup/extraPlaces';
import type { SetupFormProps } from '@/lib/invitationSetup/forms';
import { instagramLink, type SetupContactField, shownInstagram } from '@/lib/invitationSetup/sectionEdits';

type Partner = 'partnerA' | 'partnerB';

// How to reach each of the two; on any other event, one contact.
export function ContactForm({ wizard }: SetupFormProps) {
    const { context, values } = wizard.draft;
    const { names } = values;
    if (!hasContactEach(context.eventType, context.offered)) return <OneContact wizard={wizard} />;

    return (
        <div className="flex flex-col gap-5">
            <PartnerContact wizard={wizard} partner="partnerA" name={names[0]} />
            <PartnerContact wizard={wizard} partner="partnerB" name={names[1]} />
        </div>
    );
}

function PartnerContact({ wizard, partner, name }: SetupFormProps & { partner: Partner; name: string }) {
    const { section, edit } = useInvitationSetupSection(wizard.draft, 'coupleContact');
    const contact = section?.data[partner];
    const title = name.trim() || contact?.name;
    const write = useCallback(
        (field: SetupContactField, value: string) =>
            edit(({ data }) => {
                    data[partner][field] = value;
                }),
        [edit, partner],
    );

    return (
        <fieldset className="min-w-0">
            <legend className="pb-1.5 font-editorial text-xl leading-tight text-ink">{title}</legend>
            <ContactFields contact={contact} write={write} group={title} path={`${partner}.`} />
        </fieldset>
    );
}

function OneContact({ wizard }: SetupFormProps) {
    const { section, edit } = useInvitationSetupSection(wizard.draft, 'contact');
    const write = useCallback(
        (field: SetupContactField, value: string) =>
            edit(({ data }) => {
                data[field] = value;
            }),
        [edit],
    );

    return <ContactFields contact={section?.data} write={write} />;
}

type ContactFieldsProps = {
    contact: Partial<Record<SetupContactField, string>> | undefined;
    write: (field: SetupContactField, value: string) => void;
    // Whose they are, and where they are in the section.
    group?: string;
    path?: string;
};

function ContactFields({ contact, write, group, path = '' }: ContactFieldsProps) {
    const t = useTranslations('InvitationEditor.sectionSettings');
    const [instagram, setInstagram] = useState(() => shownInstagram(contact?.instagram ?? ''));
    const setPhone = useCallback((value: string) => write('phone', value), [write]);
    const setEmail = useCallback((value: string) => write('email', value), [write]);
    const typeInstagram = useCallback(
        (value: string) => {
            setInstagram(value);
            const link = instagramLink(value);
            if (link !== null) write('instagram', link);
        },
        [write],
    );
    const checkInstagram = useCallback((value: string) => (instagramLink(value) === null ? t('invalidLink') : null), [t]);

    return (
        <div className="grid grid-cols-2 gap-2.5">
            <SetupField
                type="tel"
                label={t('contactLinks.phone')}
                group={group}
                part={`${path}phone`}
                value={contact?.phone ?? ''}
                onChange={setPhone}
                maxLength={300}
            />
            <SetupField
                label={t('contactLinks.instagram')}
                group={group}
                part={`${path}instagram`}
                value={instagram}
                onChange={typeInstagram}
                check={checkInstagram}
                maxLength={300}
                autoCapitalize="none"
                spellCheck={false}
            />
            <SetupField
                type="email"
                label={t('contactLinks.email')}
                group={group}
                part={`${path}email`}
                value={contact?.email ?? ''}
                onChange={setEmail}
                maxLength={300}
                className="col-span-2"
            />
        </div>
    );
}

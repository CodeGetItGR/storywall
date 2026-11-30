'use client';

import { useCallback } from 'react';

import { ContactLinkFields } from '@/components/saveMyDate/editor/settings/ContactLinkFields';
import { SettingsGroup } from '@/components/saveMyDate/editor/settings/SettingsControls';
import { useCoupleContactSettings } from '@/hooks/useContactSettings';
import type { SectionOf, SettingsScope } from '@/hooks/useSectionSettingsPanel';
import { useSettingsHint } from '@/hooks/useSettingsHint';
import type { ContactFields, ContactLinkKey } from '@/lib/invitation/contactLinks';
import type { Partner } from '@/lib/invitation/sectionSettingsEdits';

// Both partners' links (old couple contact panel).
export function CoupleContactSettings({ scope }: { scope: SettingsScope<SectionOf<'coupleContact'>> }) {
    const contact = useCoupleContactSettings(scope);
    const hint = useSettingsHint(scope);

    return (
        <>
            {/* Partners */}
            {contact.partners.map((partner) => (
                <PartnerLinks key={partner.key} partner={partner.key} title={partner.title} fields={partner.fields} onSave={contact.save} hint={hint} />
            ))}
        </>
    );
}

type PartnerLinksProps = {
    partner: Partner;
    title: string;
    fields: ContactFields;
    onSave: (partner: Partner, key: ContactLinkKey, value: string) => void;
    hint: (path: string) => string | undefined;
};

function PartnerLinks({ partner, title, fields, onSave, hint }: PartnerLinksProps) {
    const save = useCallback((key: ContactLinkKey, value: string) => onSave(partner, key, value), [onSave, partner]);
    const placeholder = useCallback((key: ContactLinkKey) => hint(`${partner}.${key}`), [hint, partner]);

    return (
        <SettingsGroup title={title}>
            <ContactLinkFields fields={fields} onSave={save} placeholder={placeholder} />
        </SettingsGroup>
    );
}

'use client';

import { useTranslations } from 'next-intl';
import { useId } from 'react';

import { FontPairingList, type FontPairings } from '@/components/saveMyDate/editor/typography/FontPairingList';

type FontPairingSettingProps = { pairings: FontPairings };

// The host's font pairings under their label (KAN-338). Hidden when the event type has none.
export function FontPairingSetting({ pairings }: FontPairingSettingProps) {
    const t = useTranslations('InvitationEditor');
    const labelId = useId();

    if (!pairings.isLoading && pairings.presets.length === 0) return null;

    return (
        <div className="flex flex-col gap-2">
            {/* Label */}
            <span id={labelId} className="font-medium">
                {t('themeStyle.fontStyle')}
            </span>

            {/* Pairings */}
            <FontPairingList pairings={pairings} labelledBy={labelId} />
        </div>
    );
}

'use client';

import { TextColorSetting } from '@/components/saveMyDate/editor/TextColorSetting';
import type { FontPairings } from '@/components/saveMyDate/editor/typography/FontPairingList';
import { FontPairingSetting } from '@/components/saveMyDate/editor/typography/FontPairingSetting';

type HostTypographySettingsProps = {
    pairings: FontPairings;
    textColor: string;
    themeColors: readonly string[];
    onTextColor: (color: string) => void;
};

// A host's "Typography and settings" panel: the font pairings, then the colour of every text.
export function HostTypographySettings({ pairings, textColor, themeColors, onTextColor }: HostTypographySettingsProps) {
    return (
        <div className="flex flex-col gap-6">
            {/* Font pairings */}
            <FontPairingSetting pairings={pairings} />

            {/* Text colour */}
            <TextColorSetting value={textColor} themeColors={themeColors} onChange={onTextColor} />
        </div>
    );
}

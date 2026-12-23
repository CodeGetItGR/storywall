'use client';

import { useTranslations } from 'next-intl';
import { useId } from 'react';

import { SettingsGroup, SettingsRow, SettingsSelect } from '@/components/saveMyDate/editor/settings/SettingsControls';
import { useFrameSettings } from '@/hooks/useFrameSettings';
import type { InvitationEditorState } from '@/lib/invitation/editorStore';
import type { PhotoFrameElement } from '@/lib/invitation/photoFrame';
import type { ThemeDesign } from '@/lib/invitation/theme';

type ThemeCoverFrameFieldsProps = {
    element: PhotoFrameElement;
    frames: ThemeDesign['frames'];
    edit: InvitationEditorState['edit'];
};

// Which of the theme's frames the cover shows, and how it comes in. Always one of them: a host who picks the theme gets
// its frame.
export function ThemeCoverFrameFields({ element, frames, edit }: ThemeCoverFrameFieldsProps) {
    const t = useTranslations('InvitationEditor.photos');
    const frameId = useId();
    const effectId = useId();
    const settings = useFrameSettings(element, edit);

    return (
        <SettingsGroup>
            {/* Frame */}
            <SettingsRow label={t('frame')} htmlFor={frameId}>
                <SettingsSelect id={frameId} value={settings.frameId} onChange={settings.onFrame} className="w-44 shrink-0">
                    {frames.map((frame) => (
                        <option key={frame.id} value={frame.id}>
                            {frame.name}
                        </option>
                    ))}
                </SettingsSelect>
            </SettingsRow>

            {/* Effect */}
            <SettingsRow label={t('frameEffect')} htmlFor={effectId}>
                <SettingsSelect id={effectId} value={settings.animation} onChange={settings.onAnimation} className="w-44 shrink-0">
                    {settings.animations.map((value) => (
                        <option key={value} value={value}>
                            {t(`frameEffects.${value}`)}
                        </option>
                    ))}
                </SettingsSelect>
            </SettingsRow>
        </SettingsGroup>
    );
}

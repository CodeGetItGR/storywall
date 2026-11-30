'use client';

import { Plus, Trash2 } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useCallback } from 'react';

import { SECONDARY_BUTTON_CLASS } from '@/components/saveMyDate/editor/settings/SettingsControls';
import { SettingsList } from '@/components/saveMyDate/editor/settings/SettingsList';
import { SettingsTextField } from '@/components/saveMyDate/editor/settings/SettingsTextField';
import { useCoverGraduatesSettings } from '@/hooks/useCoverGraduatesSettings';
import type { SectionOf, SettingsScope } from '@/hooks/useSectionSettingsPanel';

// A Graduation event's graduates on the feed's cover: rows, and one graduate's name, degree, university and fun facts at a time.
export function CoverGraduatesSettings({ scope }: { scope: SettingsScope<SectionOf<'feedCover'>> }) {
    const t = useTranslations('InvitationEditor.sectionSettings');
    const { list, title, addLabel, setName, setDegree, setUniversity, facts, canAddFact, addFact, setFact, removeFact } = useCoverGraduatesSettings(scope);
    const graduate = list.item;

    return (
        <SettingsList title={title} addLabel={addLabel} list={list}>
            {graduate && (
                <>
                    {/* Name */}
                    <SettingsTextField label={t('name')} value={graduate.name} onSave={setName} />
                    {/* Degree */}
                    <SettingsTextField label={t('degree')} value={graduate.degree} onSave={setDegree} />
                    {/* University */}
                    <SettingsTextField label={t('university')} value={graduate.university} onSave={setUniversity} />

                    {/* Fun facts */}
                    <h5 className="pt-1 text-[11.5px] font-bold tracking-wide text-(--smd-editor-muted) uppercase">{t('funFacts')}</h5>
                    {facts(graduate).map((fact, index) => (
                        <GraduateFactField
                            // A fact has no id of its own: its place is its name, and a removal moves the ones after it up.
                            key={index}
                            graduateId={graduate.id}
                            index={index}
                            text={fact}
                            onSave={setFact}
                            onRemove={removeFact}
                        />
                    ))}
                    {canAddFact(graduate) && <AddFactButton graduateId={graduate.id} onAdd={addFact} />}
                </>
            )}
        </SettingsList>
    );
}

type GraduateFactFieldProps = {
    graduateId: string;
    index: number;
    text: string;
    onSave: (graduateId: string, index: number, text: string) => void;
    onRemove: (graduateId: string, index: number) => void;
};

// One fun fact: its number, its line and its delete.
function GraduateFactField({ graduateId, index, text, onSave, onRemove }: GraduateFactFieldProps) {
    const t = useTranslations('InvitationEditor.sectionSettings');
    const save = useCallback((next: string) => onSave(graduateId, index, next), [graduateId, index, onSave]);
    const remove = useCallback(() => onRemove(graduateId, index), [graduateId, index, onRemove]);

    return (
        <div className="flex items-end gap-2">
            {/* Fact */}
            <div className="min-w-0 flex-1">
                <SettingsTextField label={`${index + 1}.`} value={text} onSave={save} />
            </div>

            {/* Delete */}
            <button
                type="button"
                onClick={remove}
                aria-label={t('remove')}
                title={t('remove')}
                className="grid h-10 w-10 shrink-0 place-items-center rounded-[10px] bg-(--smd-editor-control) text-(--smd-editor-danger) hover:bg-white/10 focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none [&_svg]:h-4 [&_svg]:w-4"
            >
                <Trash2 aria-hidden="true" />
            </button>
        </div>
    );
}

// Adds an empty fun fact at the end.
function AddFactButton({ graduateId, onAdd }: { graduateId: string; onAdd: (graduateId: string) => void }) {
    const t = useTranslations('InvitationEditor.sectionSettings');
    const add = useCallback(() => onAdd(graduateId), [graduateId, onAdd]);

    return (
        <button type="button" onClick={add} className={SECONDARY_BUTTON_CLASS}>
            <Plus aria-hidden="true" />
            {t('addFunFact')}
        </button>
    );
}

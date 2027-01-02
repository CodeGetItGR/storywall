'use client';

import { useTranslations } from 'next-intl';
import { useCallback, useEffect, useId, useRef, useState } from 'react';

import { SetupField } from '@/components/feed/setup/SetupFields';
import { SetupIcon } from '@/components/feed/setup/SetupIcon';
import { SetupMapLink } from '@/components/feed/setup/SetupMapLink';
import { ERROR_TEXT, GROUP_TITLE, PICKED } from '@/components/feed/setup/setupStyles';
import { SetupTick } from '@/components/feed/setup/SetupTick';
import { useInvitationSetupNames } from '@/hooks/useInvitationSetupNames';
import type { SetupPlace, SetupReception } from '@/lib/invitationSetup/eventValues';
import type { SetupFormProps } from '@/lib/invitationSetup/forms';
import { cn } from '@/lib/utils';

// The date, the place and the reception: the event's own date, place and second session. Only weddings and baptisms are
// asked for a reception.
export function PlaceStep({ wizard }: SetupFormProps) {
    const t = useTranslations('InvitationEditor');
    const tCommon = useTranslations('Common');
    const names = useInvitationSetupNames(wizard.draft.context.eventType);
    const ceremonyId = useId();
    const { schedule, draft, setPart, asksReception } = wizard;
    const onDate = useCallback(() => setPart('date'), [setPart]);
    const onCeremony = useCallback(() => setPart('ceremony'), [setPart]);
    const onReception = useCallback(() => setPart('reception'), [setPart]);
    const { values, change } = draft;
    const { ceremony, reception } = values;
    // Ticked here, not already there when the step opened.
    const [ticked, setTicked] = useState(false);
    const { toggleReception } = wizard;
    const tick = useCallback(() => {
        setTicked(true);
        setPart('reception');
        toggleReception();
    }, [setPart, toggleReception]);
    const setDate = useCallback((date: string) => change({ date }), [change]);
    const setTime = useCallback((time: string) => change({ time }), [change]);
    const setCeremony = useCallback((patch: Partial<SetupPlace>) => change({ ceremony: { ...ceremony, ...patch } }), [ceremony, change]);
    const setReception = useCallback(
        (patch: Partial<SetupReception>) => reception && change({ reception: { ...reception, ...patch } }),
        [change, reception],
    );

    return (
        <div>
            {/* Date and time */}
            <div onFocus={onDate} className="grid grid-cols-[minmax(0,1fr)_9.25rem] gap-2.5 lg:grid-cols-[minmax(0,1fr)_10.5rem]">
                <SetupField
                    type="date"
                    label={t('sectionNames.date')}
                    value={values.date}
                    onChange={setDate}
                    min={schedule.locked ? undefined : schedule.today}
                    max={schedule.lastDay}
                    required={schedule.missing === 'date'}
                    disabled={schedule.locked}
                />
                <SetupField
                    type="time"
                    label={tCommon('time')}
                    value={values.time}
                    onChange={setTime}
                    required={schedule.missing === 'time'}
                    disabled={schedule.locked}
                />
            </div>
            {schedule.lockedText && <p className="mt-1.5 text-sm text-ink-muted">{schedule.lockedText}</p>}
            {schedule.problem && (
                <p role="alert" className={cn(ERROR_TEXT, 'mt-1.5')}>
                    {schedule.problem}
                </p>
            )}

            {/* Place */}
            <div
                role="group"
                aria-labelledby={ceremonyId}
                onFocus={onCeremony}
                className="mt-4 grid grid-cols-[34px_minmax(0,1fr)] items-center gap-x-3 gap-y-2.5"
            >
                <SetupIcon src={asksReception ? '/icons/church.svg' : '/icons/sections/locations.svg'} alt={names.place} />
                <h3 id={ceremonyId} className={GROUP_TITLE}>
                    {names.place}
                </h3>
                <PlaceName place={ceremony} group={names.place} part="ceremony" onChange={setCeremony} className="col-start-2" />
                <PlaceAddress place={ceremony} group={names.place} part="ceremonyAddress ceremony" onChange={setCeremony} className="col-start-2" />
                <PlaceMapLink place={ceremony} group={names.place} part="ceremonyAddress ceremony" onChange={setCeremony} className="col-start-2" />
            </div>

            {/* Reception */}
            {asksReception && (
                <div onFocus={onReception}>
                    <ReceptionToggle on={reception !== null} onToggle={tick} />
                    {reception && <ReceptionFields reception={reception} reveal={ticked} onChange={setReception} />}
                </div>
            )}
        </div>
    );
}

type PlaceProps<T> = { place: SetupPlace; group: string; part: string; onChange: (patch: T) => void; className?: string };

function PlaceName({ place, onChange, ...field }: PlaceProps<{ name: string }>) {
    const t = useTranslations('SectionStart.hints');
    const change = useCallback((name: string) => onChange({ name }), [onChange]);
    return <SetupField {...field} label={t('venueName')} value={place.name} onChange={change} maxLength={255} />;
}

function PlaceAddress({ place, onChange, ...field }: PlaceProps<{ address: string }>) {
    const t = useTranslations('SectionStart.hints');
    const change = useCallback((address: string) => onChange({ address }), [onChange]);
    return <SetupField {...field} label={t('address')} value={place.address} onChange={change} maxLength={500} />;
}

function PlaceMapLink({ place, onChange, ...field }: PlaceProps<{ mapLink: string }>) {
    const change = useCallback((mapLink: string) => onChange({ mapLink }), [onChange]);
    return <SetupMapLink {...field} value={place.mapLink} onChange={change} />;
}

function ReceptionToggle({ on, onToggle }: { on: boolean; onToggle: () => void }) {
    const t = useTranslations('InvitationSetup');
    return (
        <button
            type="button"
            role="checkbox"
            aria-checked={on}
            onClick={onToggle}
            className={cn(
                '-mx-2 mt-3.5 grid w-[calc(100%+1rem)] grid-cols-[34px_1fr_24px] items-center gap-3 rounded-2xl p-2 py-2.5 text-start text-base font-semibold text-ink focus-ring transition-colors',
                PICKED,
            )}
        >
            <SetupIcon src="/icons/cocktail.svg" alt={t('receptionAsk')} />
            {t('receptionAsk')}
            <SetupTick checked={on} square />
        </button>
    );
}

type ReceptionFieldsProps = { reception: SetupReception; reveal: boolean; onChange: (patch: Partial<SetupReception>) => void };

// reveal: they just came, under what the sheet shows, so it scrolls to them.
function ReceptionFields({ reception, reveal, onChange }: ReceptionFieldsProps) {
    const t = useTranslations('InvitationEditor.sectionSettings.places');
    const tCommon = useTranslations('Common');
    const titleId = useId();
    const setTime = useCallback((time: string) => onChange({ time }), [onChange]);
    const fields = useRef<HTMLDivElement>(null);
    useEffect(() => {
        if (reveal) fields.current?.scrollIntoView({ block: 'nearest' });
    }, [reveal]);

    return (
        <div ref={fields} role="group" aria-labelledby={titleId} className="mt-2.5 grid gap-2.5 ps-11.5 lg:grid-cols-[minmax(0,1fr)_10.5rem]">
            <h3 id={titleId} className={cn(GROUP_TITLE, 'lg:col-span-2')}>
                {t('reception')}
            </h3>
            <PlaceName place={reception} group={t('reception')} part="reception" onChange={onChange} />
            <SetupField type="time" label={tCommon('time')} value={reception.time} onChange={setTime} required />
            <PlaceAddress place={reception} group={t('reception')} part="receptionAddress reception" onChange={onChange} className="lg:col-span-2" />
            <PlaceMapLink place={reception} group={t('reception')} part="receptionAddress reception" onChange={onChange} className="lg:col-span-2" />
        </div>
    );
}

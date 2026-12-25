'use client';

import { useCallback } from 'react';

import { SETUP_EXTRAS } from '@/components/feed/setup/setupForms';
import { SetupIcon } from '@/components/feed/setup/SetupIcon';
import { PICKED } from '@/components/feed/setup/setupStyles';
import { SetupTick } from '@/components/feed/setup/SetupTick';
import { useInvitationSetupNames } from '@/hooks/useInvitationSetupNames';
import type { SetupExtraId } from '@/lib/invitationSetup/config';
import type { SetupFormProps } from '@/lib/invitationSetup/forms';
import { cn } from '@/lib/utils';

// Everything else the invitation can show: a tap adds one and opens its form.
export function ExtrasStep({ wizard }: SetupFormProps) {
    const { extras, draft, tapExtra } = wizard;
    const names = useInvitationSetupNames(draft.context.eventType);

    return (
        <div className="grid grid-cols-3 gap-1.5">
            {extras.map((id) => (
                <ExtraTile
                    key={id}
                    id={id}
                    name={names.extra(id)}
                    icon={SETUP_EXTRAS[id].icon}
                    checked={draft.ticked.includes(id)}
                    onTap={tapExtra}
                />
            ))}
        </div>
    );
}

type ExtraTileProps = { id: SetupExtraId; name: string; icon: string; checked: boolean; onTap: (id: SetupExtraId) => void };

function ExtraTile({ id, name, icon, checked, onTap }: ExtraTileProps) {
    const tap = useCallback(() => onTap(id), [id, onTap]);
    return (
        <button
            type="button"
            role="checkbox"
            aria-checked={checked}
            data-setup-tile={id}
            onClick={tap}
            className={cn(
                'relative flex min-h-23 min-w-0 flex-col items-center gap-2 rounded-[18px] pt-3.5 pb-2.5 text-center text-[13px] leading-tight text-ink focus-ring transition-colors hover:bg-[#f6f4f3] aria-checked:font-semibold',
                PICKED,
            )}
        >
            <SetupIcon src={icon} alt={name} className={cn('size-8 transition-transform motion-reduce:transition-none', checked && 'scale-110')} />
            <span className="max-w-full wrap-anywhere hyphens-auto">{name}</span>
            {checked && <SetupTick checked className="absolute top-1.5 right-1.5 size-5 [&>svg]:size-3" />}
        </button>
    );
}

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

// Everything else the invitation can show: a tap adds one and opens its form. On a phone four in a row, out to the sheet's
// edges, so all of them show and the picture keeps its room.
export function ExtrasStep({ wizard }: SetupFormProps) {
    const { extras, draft, tapExtra } = wizard;
    const names = useInvitationSetupNames(draft.context.eventType);

    return (
        <div className="-mx-3 grid grid-cols-4 gap-x-0.5 gap-y-1 lg:mx-0 lg:grid-cols-3 lg:gap-1.5">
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
                'relative flex min-h-16 min-w-0 flex-col items-center gap-1.5 rounded-[14px] pt-2 pb-1.5 text-center text-[clamp(11px,3.05vw,12px)] leading-tight text-ink focus-ring transition-colors hover:bg-[#f6f4f3] lg:min-h-23 lg:gap-2 lg:rounded-[18px] lg:pt-3.5 lg:pb-2.5 lg:text-[13px] lg:aria-checked:font-semibold',
                PICKED,
            )}
        >
            <SetupIcon
                src={icon}
                alt={name}
                className={cn('size-7 transition-transform motion-reduce:transition-none lg:size-8', checked && 'lg:scale-110')}
            />
            <span className="max-w-full wrap-anywhere hyphens-auto">{name}</span>
            {checked && (
                <SetupTick
                    checked
                    className="absolute top-1 left-[calc(50%+0.5rem)] size-4.5 lg:top-1.5 lg:right-1.5 lg:left-auto lg:size-5 [&>svg]:size-2.5 lg:[&>svg]:size-3"
                />
            )}
        </button>
    );
}

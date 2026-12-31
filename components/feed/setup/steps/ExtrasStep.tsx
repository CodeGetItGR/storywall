'use client';

import { useCallback } from 'react';

import { PricedExtraTiles } from '@/components/feed/setup/PricedExtraTiles';
import { SETUP_EXTRAS } from '@/components/feed/setup/setupForms';
import { EXTRA_TILE, PICKED } from '@/components/feed/setup/setupStyles';
import { SetupTileFace } from '@/components/feed/setup/SetupTileFace';
import { useInvitationSetupNames } from '@/hooks/useInvitationSetupNames';
import type { SetupExtraId } from '@/lib/invitationSetup/config';
import type { SetupFormProps } from '@/lib/invitationSetup/forms';
import { cn } from '@/lib/utils';

// Everything else the invitation can show: a tap adds one and opens its form. On a phone four in a row, out to the sheet's
// edges, so all of them show and the picture keeps its room. The ones that
// cost more come after.
export function ExtrasStep({ wizard }: SetupFormProps) {
    const { extras, priced, draft, tapExtra, tapPriced } = wizard;
    const names = useInvitationSetupNames(draft.context.eventType);

    return (
        <>
            {/* Free extras */}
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

            {/* Extras that cost more */}
            {priced.items.length > 0 && <PricedExtraTiles heading={priced.heading} items={priced.items} total={priced.total} onTap={tapPriced} />}
        </>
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
            className={cn(EXTRA_TILE, 'hover:bg-[#f6f4f3]', PICKED)}
        >
            <SetupTileFace name={name} icon={icon} checked={checked} />
        </button>
    );
}

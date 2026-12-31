'use client';

import { useTranslations } from 'next-intl';

import { SwitchTrack } from '@/components/admin/SwitchTrack';
import type { ModuleRow } from '@/hooks/useModulesTab';
import type { ModuleChoice } from '@/lib/eventTypeModules';
import { cn } from '@/lib/utils';

export function ModuleSwitchRow({
    row,
    isLocked,
    onFlipAction,
    onSettingsAction,
}: {
    row: ModuleRow;
    isLocked: boolean;
    onFlipAction: (choice: ModuleChoice) => void;
    onSettingsAction?: () => void;
}) {
    const t = useTranslations('AdminPage.eventTypesPage.modules');

    function handleFlip() {
        onFlipAction(row.choice);
    }

    return (
        <li className="flex min-h-14 items-center gap-3 py-2">
            <div className="min-w-0 flex-1">
                <p className={cn('text-sm font-semibold', row.isOn ? 'text-ink' : 'text-ink-muted')}>{row.name}</p>
                {row.about && <p className="text-[13px] leading-snug text-ink-muted">{row.about}</p>}
            </div>
            {/* Its settings, while it is on */}
            {onSettingsAction && row.isOn && (
                <button
                    type="button"
                    onClick={onSettingsAction}
                    className="min-h-10 shrink-0 rounded-md px-2 text-sm font-semibold text-ink-muted underline-offset-4 hover:text-ink hover:underline"
                >
                    {t('settings')}
                </button>
            )}
            <button
                type="button"
                role="switch"
                aria-checked={row.isOn}
                aria-label={row.name}
                disabled={isLocked}
                onClick={handleFlip}
                className="flex min-h-10 min-w-11 shrink-0 items-center justify-end disabled:cursor-not-allowed disabled:opacity-55"
            >
                <SwitchTrack checked={row.isOn} />
            </button>
        </li>
    );
}

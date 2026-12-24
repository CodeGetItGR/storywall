'use client';

import { ArrowLeft, ArrowRight, Check, Eye, type LucideIcon, SkipForward, X } from 'lucide-react';
import { useTranslations } from 'next-intl';

import { BAR_RAISED, BAR_RAISED_SLOT, BAR_ROUND, BAR_WRAPPER, barNavClass } from '@/components/feed/phase/barStyles';
import type { InvitationSetupWizard } from '@/hooks/useInvitationSetupWizard';
import { cn } from '@/lib/utils';

type SetupBarProps = { wizard: InvitationSetupWizard; formId: string };

// The setup wizard's bar, in the feed bar's look: Back · Preview · the main button · Skip · Close. The main button sends
// the step's form, so the browser checks its fields first; while the preview is up it only puts the form back.
export function SetupBar({ wizard, formId }: SetupBarProps) {
    const t = useTranslations('InvitationEditor');
    const tWizard = useTranslations('CreateEventPage.wizard');
    const tFeed = useTranslations('FeedPage');
    const { form, isLast, preview, saving, uploading, canGoBack, back, togglePreview, next, skip, close } = wizard;
    const busy = saving || uploading;
    const mainLabel = form ? t('tour.done') : tWizard('plan.continue');
    const MainIcon = form || isLast ? Check : ArrowRight;

    return (
        <div className="pointer-events-none absolute inset-x-0 bottom-0 z-20 flex justify-center">
            <div className={cn('pointer-events-auto w-full max-w-lg', BAR_WRAPPER)}>
                <div className={barNavClass(false)}>
                    {/* Back */}
                    <BarButton Icon={ArrowLeft} label={t('back')} onClick={back} disabled={!canGoBack || saving} />

                    {/* Preview */}
                    <BarButton Icon={Eye} label={t('preview')} onClick={togglePreview} pressed={preview} />

                    {/* Save and go on */}
                    <span className={BAR_RAISED_SLOT}>
                        <button
                            type={preview ? 'button' : 'submit'}
                            form={formId}
                            onClick={preview ? next : undefined}
                            disabled={busy}
                            aria-busy={busy}
                            aria-label={mainLabel}
                            title={mainLabel}
                            className={cn(BAR_RAISED, 'transition-transform active:scale-95 disabled:opacity-60')}
                        >
                            <MainIcon className={cn('size-7', busy && 'motion-safe:animate-pulse')} strokeWidth={2.5} aria-hidden="true" />
                        </button>
                    </span>

                    {/* Skip */}
                    <BarButton Icon={SkipForward} label={t('tour.skip')} onClick={skip} disabled={busy || form !== null} />

                    {/* Close */}
                    <BarButton Icon={X} label={tFeed('close')} onClick={close} disabled={saving} />
                </div>
            </div>
        </div>
    );
}

type BarButtonProps = { Icon: LucideIcon; label: string; onClick: () => void; disabled?: boolean; pressed?: boolean };

function BarButton({ Icon, label, onClick, disabled = false, pressed }: BarButtonProps) {
    return (
        <button
            type="button"
            onClick={onClick}
            disabled={disabled}
            aria-pressed={pressed}
            aria-label={label}
            title={label}
            className={cn(
                BAR_ROUND,
                'text-ink disabled:opacity-35 disabled:hover:bg-transparent aria-pressed:bg-[#fbe3d3] aria-pressed:text-[#c2582c]',
            )}
        >
            <Icon className="size-5.5" aria-hidden="true" />
        </button>
    );
}

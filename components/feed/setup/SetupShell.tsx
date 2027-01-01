'use client';

import { useTranslations } from 'next-intl';
import { type ReactNode, useId, useRef } from 'react';

import { SetupBar } from '@/components/feed/setup/SetupBar';
import { SetupIcon } from '@/components/feed/setup/SetupIcon';
import { SetupNextField } from '@/components/feed/setup/SetupNextField';
import { SetupProgress } from '@/components/feed/setup/SetupProgress';
import { SetupSheetBody } from '@/components/feed/setup/SetupSheetBody';
import { SetupStage } from '@/components/feed/setup/SetupStage';
import { ERROR_TEXT } from '@/components/feed/setup/setupStyles';
import { SetupSwitchTip } from '@/components/feed/setup/SetupSwitchTip';
import { SetupTotal } from '@/components/feed/setup/SetupTotal';
import { useInvitationSetupFocus } from '@/hooks/useInvitationSetupFocus';
import type { InvitationSetupPicture } from '@/hooks/useInvitationSetupPicture';
import { useInvitationSetupTyping } from '@/hooks/useInvitationSetupTyping';
import type { InvitationSetupWizard } from '@/hooks/useInvitationSetupWizard';
import type { PricedExtrasTotalView } from '@/hooks/usePricedExtras';
import type { SetupStepId } from '@/lib/invitationSetup/config';
import { cn } from '@/lib/utils';

export const SETUP_TITLE = 'font-editorial text-[27px] leading-[1.15] font-normal tracking-[-0.015em] text-ink outline-none lg:text-[33px]';

// The steps that fill in nothing the picture shows: on a phone their sheet may cover more of it, so the whole question fits.
const ASIDE: readonly SetupStepId[] = ['role', 'partner'];

type SetupShellProps = {
    wizard: InvitationSetupWizard;
    picture: InvitationSetupPicture;
    icon: string;
    title: string;
    line?: string | null;
    // What everything picked costs, on the step that has prices.
    total?: PricedExtrasTotalView | null;
    children: ReactNode;
};

// The setup wizard's screen: the picture over the sheet that asks, and the bar; side by side on a wide screen. The
// preview leaves only the picture and the bar. After the last step the sheet only says it is ready. While the phone keyboard is
// open the sheet is only the field being typed in, and the picture has the rest.
export function SetupShell({ wizard, picture, icon, title, line, total, children }: SetupShellProps) {
    const t = useTranslations('InvitationSetup');
    const tEditor = useTranslations('InvitationEditor');
    const root = useRef<HTMLDivElement>(null);
    const formId = useId();
    const tipId = useId();
    const { index, step, steps, form, preview, ready, showsSwitchTip, saving, error, submit, removeExtra, close } = wizard;
    useInvitationSetupFocus(root, wizard);
    const { typing, isLast, next, handlers } = useInvitationSetupTyping(root, ready || preview ? '' : (form ?? String(index)));
    const isTyping = typing !== null;
    const hasTotal = total !== undefined;

    return (
        <div ref={root} {...handlers} className="relative flex min-h-0 flex-1 flex-col lg:flex-row">
            {/* Picture */}
            <div className={cn('relative min-h-0 min-w-0 flex-1', !preview && 'lg:flex-none lg:basis-[52%]')}>
                <SetupStage picture={picture} typing={typing} />

                {/* Progress */}
                {!ready && !preview && <SetupProgress index={index} count={steps.length} />}
            </div>

            {ready ? (
                <div className="relative z-10 -mt-6.5 flex flex-none flex-col items-center justify-center gap-4 rounded-t-[28px] bg-white px-5.5 pt-6 pb-[calc(env(safe-area-inset-bottom,0px)+1.375rem)] text-center shadow-[0_-10px_34px_rgba(0,0,0,0.09)] lg:mt-0 lg:flex-1 lg:rounded-none lg:p-8.5">
                    {/* Ready */}
                    <h2 className={SETUP_TITLE}>{t('ready')}</h2>
                    {showsSwitchTip && <SetupSwitchTip id={tipId} />}
                    <button
                        type="button"
                        data-setup-see=""
                        aria-describedby={showsSwitchTip ? tipId : undefined}
                        onClick={close}
                        className="min-h-13.5 w-full rounded-full bg-[linear-gradient(120deg,#ff8fb3,#ff9a7d_55%,#ffc27a)] px-8.5 text-[17px] font-bold text-ink focus-ring transition-transform active:scale-[0.985] lg:w-auto"
                    >
                        {t('see')}
                    </button>
                </div>
            ) : (
                <div
                    className={
                        preview
                            ? 'absolute inset-x-0 bottom-0 z-10'
                            : cn(
                                  'relative z-10 -mt-6.5 flex flex-none flex-col overflow-hidden rounded-t-[28px] bg-white px-5.5 shadow-[0_-10px_34px_rgba(0,0,0,0.09)] lg:mt-0 lg:max-h-none lg:min-w-0 lg:flex-1 lg:justify-center lg:rounded-none lg:px-8.5 lg:pt-8.5',
                                  isTyping ? 'pt-3 pb-2.5' : 'pt-6',
                                  !isTyping && (ASIDE.includes(step) ? 'max-h-[76%]' : 'max-h-[max(55%,min(70%,20rem))]'),
                              )
                    }
                >
                    {/* What the step asks */}
                    <form id={formId} onSubmit={submit} className={preview ? 'hidden' : 'contents'}>
                        {/* Header. The total is beside the title; on a phone the title needs the whole row, so it is beside the line. */}
                        <div
                            className={cn(
                                'grid flex-none grid-cols-[minmax(0,1fr)_auto] items-baseline gap-x-2 lg:items-center lg:gap-x-3',
                                // Room under the price, which the extras scroll up to.
                                hasTotal && 'pb-2.5 lg:pb-0',
                                isTyping && 'hidden',
                            )}
                        >
                            {/* Title */}
                            <div className={cn('col-span-2 flex items-center gap-3', hasTotal && 'lg:col-span-1')}>
                                <SetupIcon src={icon} alt={title} className="size-7.5" />
                                <h2 data-setup-title="" tabIndex={-1} className={cn(SETUP_TITLE, 'min-w-0 flex-1 break-words')}>
                                    {title}
                                </h2>
                                {form && (
                                    <button
                                        type="button"
                                        onClick={removeExtra}
                                        disabled={saving}
                                        className="-my-2 min-h-11 rounded-md px-1 text-[15px] font-semibold text-ink-muted focus-ring disabled:opacity-50"
                                    >
                                        {tEditor('sectionSettings.remove')}
                                    </button>
                                )}
                            </div>
                            {line && (
                                <p className={cn('row-start-2 mt-1.5 text-[15px] text-ink-muted', hasTotal ? 'max-lg:mt-3' : 'col-span-2')}>{line}</p>
                            )}

                            {/* Total */}
                            {hasTotal && <SetupTotal total={total} className="col-start-2 row-start-2 lg:row-span-2 lg:row-start-1" />}
                        </div>
                        {error && (
                            <p role="alert" className={cn(ERROR_TEXT, 'mt-1.5 flex-none', isTyping && 'hidden')}>
                                {error}
                            </p>
                        )}

                        {/* Fields */}
                        <SetupSheetBody key={form ?? index} isTyping={isTyping}>
                            {children}
                        </SetupSheetBody>
                    </form>

                    {/* Bar, or the way to the next field */}
                    {isTyping ? <SetupNextField isLast={isLast} onNext={next} /> : <SetupBar wizard={wizard} formId={formId} />}
                </div>
            )}
        </div>
    );
}

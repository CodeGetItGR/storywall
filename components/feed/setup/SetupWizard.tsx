'use client';

import { useTranslations } from 'next-intl';
import type { ReactNode } from 'react';

import { SETUP_EXTRAS } from '@/components/feed/setup/setupForms';
import { SetupShell } from '@/components/feed/setup/SetupShell';
import { SETUP_STEPS, setupStepIcon } from '@/components/feed/setup/setupSteps';
import { EditorLeaveDialog } from '@/components/saveMyDate/editor/EditorLeaveDialog';
import { ConfirmActionModal } from '@/components/ui/ConfirmActionModal';
import { Modal } from '@/components/ui/modal';
import { setupTitle } from '@/hooks/useInvitationSetupFocus';
import { useInvitationSetupNames } from '@/hooks/useInvitationSetupNames';
import { useInvitationSetupPicture } from '@/hooks/useInvitationSetupPicture';
import { type SetupWizardInput, useInvitationSetupWizard } from '@/hooks/useInvitationSetupWizard';

type SetupWizardProps = SetupWizardInput & {
    // What the last screen offers in place of its one button. see: closes the wizard, as that button does.
    end?: (see: () => void) => ReactNode;
};

// The setup wizard, full screen over the feed.
export function SetupWizard({ end, ...input }: SetupWizardProps) {
    const t = useTranslations('InvitationSetup');
    const tEditor = useTranslations('InvitationEditor');
    const wizard = useInvitationSetupWizard(input);
    const picture = useInvitationSetupPicture(wizard);
    const names = useInvitationSetupNames(input.event.eventType, wizard.partner.notice?.displayName);
    const { form, step } = wizard;
    const Form = form && SETUP_EXTRAS[form].Form;
    const { Step } = SETUP_STEPS[step];

    return (
        <Modal
            open
            size="full"
            ariaLabel={t('guide')}
            showCloseButton={false}
            dismissOnBack={false}
            closeDisabled={wizard.saving}
            initialFocus={setupTitle}
            onClose={wizard.dismiss}
        >
            {/* Step, or one extra's form */}
            {form && Form ? (
                <SetupShell wizard={wizard} picture={picture} end={end} icon={SETUP_EXTRAS[form].icon} title={names.extra(form)}>
                    <Form wizard={wizard} />
                </SetupShell>
            ) : (
                <SetupShell
                    wizard={wizard}
                    picture={picture}
                    end={end}
                    icon={setupStepIcon(step, input.event.eventType)}
                    title={names.step(step)}
                    line={names.line(step)}
                    total={step === 'extras' ? wizard.priced.total : undefined}
                >
                    <Step wizard={wizard} />
                </SetupShell>
            )}

            {/* Unsaved changes */}
            <EditorLeaveDialog open={wizard.leaving} onLeave={wizard.leave} onStay={wizard.stay} />

            {/* Delete the reception */}
            <ConfirmActionModal
                open={wizard.askReception}
                title={t('deleteReception.title')}
                body={t('deleteReception.body')}
                confirmLabel={tEditor('delete')}
                cancelLabel={tEditor('cancel')}
                onCloseAction={wizard.keepReception}
                onConfirmAction={wizard.deleteReception}
            />
        </Modal>
    );
}

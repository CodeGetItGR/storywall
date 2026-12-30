import { cleanup, render, screen } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { PlanModuleConfigFields } from '@/components/admin/plans/PlanModuleConfigFields';
import { knownConfigFields } from '@/lib/planModuleConfig';
import messages from '@/messages/en.json';

const text = messages.AdminPage.plans.grid.cell.fields;

function renderGallery(lockedOnKeys: string[]) {
    render(
        <NextIntlClientProvider locale="en" messages={messages}>
            <PlanModuleConfigFields
                fields={knownConfigFields('gallery')}
                draft={{ qrUploadEnabled: 'false', memberArchiveAfterEnd: 'false' }}
                limitedKeys={[]}
                lockedOnKeys={lockedOnKeys}
                errors={{}}
                onLimitModeChangeAction={vi.fn()}
                onLimitValueChangeAction={vi.fn()}
                onSwitchChangeAction={vi.fn()}
                onTypeChangeAction={vi.fn()}
            />
        </NextIntlClientProvider>,
    );
    return {
        upload: screen.getByRole('switch', { name: text.qrUploadEnabled }),
        download: screen.getByRole('switch', { name: new RegExp(text.memberArchiveAfterEnd) }),
    };
}

afterEach(cleanup);

describe('PlanModuleConfigFields', () => {
    it('shows a locked setting on, whatever is saved, and leaves the rest alone', () => {
        const { upload, download } = renderGallery(['qrUploadEnabled']);
        expect(upload).toBeChecked();
        expect(upload).toBeDisabled();
        expect(download).not.toBeChecked();
        expect(download).toBeEnabled();
    });

    it('leaves every setting to the admin when nothing is locked', () => {
        const { upload } = renderGallery([]);
        expect(upload).not.toBeChecked();
        expect(upload).toBeEnabled();
    });
});

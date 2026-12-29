import { cleanup, render, screen } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { PlanCreateAssignments } from '@/components/admin/PlanCreateAssignments';
import type { PlatformModuleResponseDto } from '@/lib/api/types';
import messages from '@/messages/en.json';

function moduleItem(moduleKey: string, name: string): PlatformModuleResponseDto {
    return { id: moduleKey, moduleKey, name, description: null, isEnabled: true, sortOrder: 0 };
}

afterEach(cleanup);

describe('PlanCreateAssignments', () => {
    it('locks a ticked module that another one brings', () => {
        render(
            <NextIntlClientProvider locale="en" messages={messages}>
                <PlanCreateAssignments
                    eventTypeKey="WEDDING"
                    moduleKeys={['posts', 'gallery']}
                    lockedModuleKeys={['gallery']}
                    eventTypes={[]}
                    modules={[moduleItem('posts', 'Posts'), moduleItem('gallery', 'Gallery'), moduleItem('wishbook', 'Wishbook')]}
                    onEventTypeSelectAction={vi.fn()}
                    onModuleChangeAction={vi.fn()}
                />
            </NextIntlClientProvider>,
        );

        const gallery = screen.getByRole('checkbox', { name: 'Gallery' });
        expect(gallery).toBeChecked();
        expect(gallery).toBeDisabled();
        expect(screen.getByRole('checkbox', { name: 'Posts' })).toBeEnabled();
        expect(screen.getByRole('checkbox', { name: 'Wishbook' })).toBeEnabled();
    });
});

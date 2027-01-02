import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';

import { settle, stubBrowser, TestApp } from '@/components/feed/edit/feedEditTopTestKit';
import { router } from '@/components/feed/visitor/navigationMock.testUtils';
import { VisitorGuideEnd } from '@/components/feed/visitor/VisitorGuideEnd';
import en from '@/messages/en.json';

vi.mock('next/navigation', async () => (await import('@/components/feed/visitor/navigationMock.testUtils')).navigationMock);

vi.mock('@/components/saveMyDate/invitation/invitationFonts', () => ({ INVITATION_FONT_CLASSES: '' }));

const { publish } = en.InvitationEditor;
const { saveToAccount } = en.InvitationTrial;
const onClose = vi.fn();
const onPublish = vi.fn();

type Trial = Parameters<typeof VisitorGuideEnd>[0]['trial'];
const show = (trial: Partial<Trial>) =>
    render(
        <TestApp app={{ event: null, member: null, user: null }}>
            <VisitorGuideEnd
                trial={{ id: 't-1', remembered: true, flush: async () => true, saveError: () => null, ...trial }}
                onSee={vi.fn()}
                onClose={onClose}
                onPublish={onPublish}
            />
        </TestApp>,
    );
const press = async (name: string) => {
    fireEvent.click(screen.getByRole('button', { name }));
    await settle();
};

beforeEach(() => {
    stubBrowser();
    vi.clearAllMocks();
});
afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
});

it.each([publish, saveToAccount])('%s opens the editor, which says so, when not everything is saved', async (name) => {
    show({ flush: async () => false });
    await press(name);
    expect(onClose).toHaveBeenCalledOnce();
    expect(onPublish).not.toHaveBeenCalled();
    expect(router.push).not.toHaveBeenCalled();
});

it('stays for the message about newer changes from another tab', async () => {
    show({ flush: async () => false, saveError: () => 'newer' });
    await press(publish);
    expect(onClose).not.toHaveBeenCalled();
    expect(onPublish).not.toHaveBeenCalled();
});

it('offers no account where leaving the page would lose the invitation', () => {
    show({ remembered: false });
    expect(screen.getByRole('button', { name: publish })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: saveToAccount })).toBeNull();
});

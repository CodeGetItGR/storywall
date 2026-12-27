import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import type { ComponentProps } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { FeedGiftBlock } from '@/components/feed/modules/FeedGiftBlock';
import { FeedGiftModule } from '@/components/feed/modules/FeedModuleContentBlocks';
import type { EventDetailResponseDto } from '@/lib/api/types';
import en from '@/messages/en.json';

const viewer = vi.hoisted(() => ({ isHost: false }));
const server = vi.hoisted(() => ({ account: undefined as object | null | undefined }));
vi.mock('@/providers/EventProvider', () => ({ useIsHost: () => viewer.isHost, useActiveMember: () => null }));
vi.mock('@/hooks/useModuleCopy', () => ({ useModuleCopy: () => () => ({ name: 'Gifts' }) }));
vi.mock('@/hooks/useGiftAccount', () => ({ useGiftAccount: () => ({ data: server.account, isLoading: server.account === undefined }) }));

const ACCOUNT = { iban: 'GR1601101250000000012300695', accountHolder: 'Eleni G.', bankName: 'Alpha Bank', note: null };
const IBAN = 'GR16 0110 1250 0000 0001 2300 695';
const writeText = vi.fn(async () => undefined);

beforeEach(() => {
    vi.stubGlobal(
        'ResizeObserver',
        class {
            observe() {}
            disconnect() {}
        },
    );
    vi.stubGlobal('navigator', { ...window.navigator, clipboard: { writeText } });
    writeText.mockClear();
    viewer.isHost = false;
    server.account = ACCOUNT;
});
afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
});

const inEnglish = (node: React.ReactNode) =>
    render(
        <NextIntlClientProvider locale="en" messages={en} timeZone="Europe/Athens">
            {node}
        </NextIntlClientProvider>,
    );

describe('FeedGiftBlock', () => {
    const draw = (props: Partial<ComponentProps<typeof FeedGiftBlock>> = {}) =>
        inEnglish(<FeedGiftBlock name="Gifts" account={ACCOUNT} {...props} />);

    it('shows the bank, the holder and the IBAN in place, with nothing to open', () => {
        draw();
        expect(screen.getByRole('heading', { name: 'Gifts' })).toBeInTheDocument();
        for (const text of ['Bank name', 'Alpha Bank', 'Account holder', 'Eleni G.', 'IBAN', IBAN])
            expect(screen.getByText(text)).toBeInTheDocument();
        expect(screen.queryByRole('link')).toBeNull();
        expect(screen.getAllByRole('button')).toHaveLength(1);
    });

    it('copies the IBAN and says so', async () => {
        draw();
        await act(async () => fireEvent.click(screen.getByRole('button', { name: 'Copy IBAN' })));
        expect(writeText).toHaveBeenCalledWith(IBAN);
        expect(screen.getByRole('button', { name: 'Copied' })).toBeInTheDocument();
    });

    it("shows the host's note only when there is one", () => {
        draw({ account: { ...ACCOUNT, note: 'Thank you!\nMaria & Nikos' } });
        expect(screen.getByText(/Thank you!/)).toBeInTheDocument();
        cleanup();
        draw({ account: { ...ACCOUNT, note: '  ' } });
        expect(screen.queryByText(en.GiftsPage.accountSubtitle)).toBeNull();
    });

    it('has nothing to copy while the IBAN is still to be typed', () => {
        draw({ account: { iban: '', accountHolder: '', bankName: '', note: null } });
        expect(screen.getByText('IBAN')).toBeInTheDocument();
        expect(screen.queryByRole('button')).toBeNull();
    });
});

describe('FeedGiftModule', () => {
    const event = { id: 'e1', eventType: 'WEDDING', modules: [] } as unknown as EventDetailResponseDto;
    const draw = (props: Partial<ComponentProps<typeof FeedGiftModule>> = {}) =>
        inEnglish(<FeedGiftModule event={event} available underTools={false} {...props} />);
    const open = () => screen.queryByRole('link', { name: en.FeedEditor.moduleOpen });

    it("shows a guest and a host the event's account", () => {
        draw();
        expect(screen.getByText(IBAN)).toBeInTheDocument();
        cleanup();
        viewer.isHost = true;
        draw();
        expect(screen.getByText(IBAN)).toBeInTheDocument();
        expect(open()).toBeNull();
    });

    it('without an account keeps the way to add it for the host, and draws nothing for a guest', () => {
        server.account = null;
        const { container } = draw();
        expect(container).toBeEmptyDOMElement();
        cleanup();
        viewer.isHost = true;
        draw();
        expect(open()).toHaveAttribute('href', '/events/e1/tools/gifts');
        cleanup();
        // Previewed as a guest gets it.
        expect(draw({ asGuest: true }).container).toBeEmptyDOMElement();
        cleanup();
        // Edit mode: the card holds the block's tools.
        draw({ asGuest: true, underTools: true });
        expect(open()).not.toBeNull();
    });

    it('draws nothing while the account is on its way', () => {
        server.account = undefined;
        viewer.isHost = true;
        expect(draw().container).toBeEmptyDOMElement();
    });

    it("shows what the setup guide's host has typed, not saved yet", () => {
        server.account = null;
        draw({ asGuest: true, typed: { iban: '', accountHolder: 'Eleni G.', bankName: '' } });
        expect(screen.getByText('Eleni G.')).toBeInTheDocument();
        expect(open()).toBeNull();
    });
});

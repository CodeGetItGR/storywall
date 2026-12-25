import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { type FeedOpeningChoices, FeedOpeningPicker } from '@/components/feed/edit/FeedOpeningPicker';
import { feedPageBackdrop } from '@/lib/feedPageBackdrop';
import { INVITATION_SCHEMA_VERSION, type InvitationDocument } from '@/lib/invitation/document';
import { buildRenderContext } from '@/lib/invitation/render';
import { SAMPLE_SECTIONS, SAMPLE_THEME } from '@/lib/invitation/samples';
import { openingLook } from '@/lib/openings/openingLook';

vi.mock('next-intl', () => ({ useTranslations: () => (key: string) => key }));
vi.mock('@/components/saveMyDate/invitation/invitationFonts', () => ({ INVITATION_FONT_CLASSES: '' }));

afterEach(cleanup);

const document: InvitationDocument = { schemaVersion: INVITATION_SCHEMA_VERSION, themeId: 'theme-1', overrides: {}, sections: [] };
const look = openingLook({
    ctx: buildRenderContext(document, SAMPLE_THEME, () => undefined),
    backdrop: feedPageBackdrop(document, SAMPLE_THEME, () => undefined),
    pageBackground: null,
    defaultLook: null,
    themeId: document.themeId,
    frame: { cover: SAMPLE_SECTIONS.feedCover },
});

function renderPicker(choices: Partial<FeedOpeningChoices> = {}) {
    const props: FeedOpeningChoices = {
        value: 'envelope',
        look,
        words: { title: 'Μαρία & Γιώργος', mark: { kind: 'heart' }, date: null },
        disabled: false,
        loading: false,
        returned: false,
        onPick: vi.fn(),
        onPreview: vi.fn(),
        onReturned: vi.fn(),
        ...choices,
    };
    render(<FeedOpeningPicker {...props} />);
    return props;
}

const radio = (name: string) => screen.getByRole('radio', { name });

describe('FeedOpeningPicker', () => {
    it('offers the four openings and none, and sends a pick', async () => {
        const { onPick } = renderPicker();
        expect(screen.getByRole('radiogroup', { name: 'heading' })).toBeInTheDocument();
        expect(screen.getAllByRole('radio').map((card) => card.getAttribute('aria-label'))).toEqual([
            'names.envelope',
            'names.doors',
            'names.bow',
            'names.glass',
            'none',
        ]);
        expect(radio('names.envelope')).toBeChecked();
        fireEvent.click(radio('none'));
        expect(onPick).toHaveBeenCalledWith('none');
        // Each card draws its opening once that has loaded.
        await vi.waitFor(() => expect(radio('names.doors').querySelector('[data-part="doorLeft"]')).not.toBeNull());
        expect(radio('none').querySelector('[data-part]')).toBeNull();
    });

    it('moves with the arrow keys, from one tab stop', () => {
        const { onPick } = renderPicker({ value: 'doors' });
        expect(screen.getAllByRole('radio').filter((card) => card.tabIndex === 0)).toEqual([radio('names.doors')]);
        fireEvent.keyDown(radio('names.doors'), { key: 'ArrowRight' });
        expect(onPick).toHaveBeenCalledWith('bow');
        expect(radio('names.bow')).toHaveFocus();
    });

    it('previews the opening picked, and has nothing to preview without one', () => {
        const { onPreview } = renderPicker();
        fireEvent.click(screen.getByRole('button', { name: 'preview' }));
        expect(onPreview).toHaveBeenCalledOnce();
        cleanup();
        renderPicker({ value: 'none' });
        expect(screen.queryByRole('button', { name: 'preview' })).toBeNull();
    });

    it('puts a host back from Preview on its button', () => {
        const { onReturned } = renderPicker({ returned: true });
        expect(screen.getByRole('button', { name: 'preview' })).toHaveFocus();
        expect(onReturned).toHaveBeenCalledOnce();
    });

    it('leaves the focus with another dialog that holds it', () => {
        const dialog = window.document.createElement('div');
        dialog.setAttribute('role', 'dialog');
        const stay = window.document.createElement('button');
        dialog.append(stay);
        window.document.body.append(dialog);
        stay.focus();
        const { onReturned } = renderPicker({ returned: true });
        expect(stay).toHaveFocus();
        expect(onReturned).toHaveBeenCalledOnce();
        dialog.remove();
    });

    it('spins on Preview while a slow opening loads, under the same name', () => {
        vi.useFakeTimers();
        renderPicker({ loading: true });
        const button = screen.getByRole('button', { name: 'preview' });
        expect(button).toHaveAttribute('aria-busy', 'true');
        expect(button.querySelector('.animate-spin')).toBeNull();
        act(() => vi.advanceTimersByTime(300));
        expect(button.querySelector('.animate-spin')).not.toBeNull();
        expect(screen.getByRole('button', { name: 'preview' })).toBe(button);
        expect(button).toBeEnabled();
        vi.useRealTimers();
    });

    it('waits while a theme loads or Save runs', () => {
        renderPicker({ disabled: true });
        expect(radio('names.bow')).toHaveAttribute('aria-disabled', 'true');
        expect(screen.getByRole('button', { name: 'preview' })).toBeDisabled();
    });
});

import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { FeedEditRow } from '@/components/feed/edit/FeedEditRow';
import en from '@/messages/en.json';

afterEach(cleanup);

function renderRow(props: Partial<Parameters<typeof FeedEditRow>[0]> = {}) {
    const handlers = { onPreview: vi.fn(), onCancel: vi.fn(), onSave: vi.fn() };
    render(
        <NextIntlClientProvider locale="en" messages={en}>
            <FeedEditRow saving={false} failed={false} previewing={false} {...handlers} {...props} />
        </NextIntlClientProvider>,
    );
    return handlers;
}

const names = () => screen.getAllByRole('button').map((button) => button.getAttribute('aria-label') ?? button.textContent);

describe('FeedEditRow', () => {
    it('says what an unpaid event allows when the save had too many photos', () => {
        renderRow({ failed: true, photoLimit: true });
        expect(screen.getByRole('alert').textContent).toBe('You can add up to 15 photos until you publish.');
    });

    it('runs Save, Cancel, ?, the eye, then the switch, and each does its job', () => {
        const onTour = vi.fn();
        const on = renderRow({ onTour, modeSwitch: <button type="button">switch</button> });
        const { save, cancel, preview, tour } = en.InvitationEditor;
        expect(names()).toEqual([save, cancel, tour.help, preview, 'switch']);
        for (const name of [save, cancel, tour.help, preview]) fireEvent.click(screen.getByRole('button', { name }));
        expect([on.onSave, on.onCancel, onTour, on.onPreview].every((fn) => fn.mock.calls.length === 1)).toBe(true);
    });

    it('has no ? without a tour to start', () => {
        renderRow();
        expect(screen.queryByRole('button', { name: en.InvitationEditor.tour.help })).toBeNull();
    });

    it('turns the eye to Edit while previewing, with ? out of sight in its place', () => {
        renderRow({ previewing: true, onTour: vi.fn() });
        expect(screen.getByRole('button', { name: en.FeedEditor.edit })).toHaveAttribute('aria-pressed', 'true');
        expect(document.querySelector(`[aria-label="${en.InvitationEditor.tour.help}"]`)).toHaveClass('invisible');
    });

    it('keeps the Save label while saving, marks it busy, and shows the save error under the row', () => {
        renderRow({ saving: true, failed: true });
        const save = screen.getByRole('button', { name: en.InvitationEditor.save });
        expect(save).toHaveAttribute('aria-busy', 'true');
        expect(save).toBeDisabled();
        expect(screen.getByRole('alert').textContent).toBe(en.FeedEditor.saveFailed);
    });

    it('marks the eye and Save for the tour to light', () => {
        renderRow();
        expect(screen.getByRole('button', { name: en.InvitationEditor.preview })).toHaveAttribute('data-editor-tour', 'preview');
        expect(screen.getByRole('button', { name: en.InvitationEditor.save })).toHaveAttribute('data-editor-tour', 'save');
    });
});

import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { useState } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { FeedInlineField } from '@/components/feed/edit/FeedInlineField';

function Field({ singleLine = false, onDone }: { singleLine?: boolean; onDone?: () => void }) {
    const [value, setValue] = useState('Our day');
    return <FeedInlineField text={{ value, label: 'Title', maxLength: 50, onChange: setValue, onDone }} tag="span" singleLine={singleLine} />;
}

// The event's title or Description typed in place on the feed (KAN-279).
describe('FeedInlineField', () => {
    afterEach(cleanup);

    it('opens for typing on a tap and closes when the host leaves it', () => {
        const onDone = vi.fn();
        render(<Field onDone={onDone} />);
        fireEvent.click(screen.getByRole('button', { name: 'Title' }));
        const box = screen.getByRole('textbox', { name: 'Title' });
        expect(box).toHaveFocus();
        fireEvent.change(box, { target: { value: 'Our big day' } });
        fireEvent.blur(box);
        expect(onDone).toHaveBeenCalledOnce();
        expect(screen.getByRole('button', { name: 'Title' })).toHaveTextContent('Our big day');
    });

    it('opens from the keyboard', () => {
        render(<Field />);
        fireEvent.keyDown(screen.getByRole('button', { name: 'Title' }), { key: 'Enter' });
        expect(screen.getByRole('textbox', { name: 'Title' })).toBeInTheDocument();
    });

    it('keeps a one-line text on one line: Enter ends the typing', () => {
        render(<Field singleLine />);
        fireEvent.click(screen.getByRole('button', { name: 'Title' }));
        const box = screen.getByRole('textbox', { name: 'Title' });
        fireEvent.change(box, { target: { value: 'Our\nday' } });
        expect(box).toHaveValue('Our day');
        fireEvent.keyDown(box, { key: 'Enter' });
        expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
    });

    it('starts a new line on Enter in a longer text and closes on Escape', () => {
        render(<Field />);
        fireEvent.click(screen.getByRole('button', { name: 'Title' }));
        const box = screen.getByRole('textbox', { name: 'Title' });
        fireEvent.keyDown(box, { key: 'Enter' });
        expect(box).toBeInTheDocument();
        fireEvent.keyDown(box, { key: 'Escape' });
        expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
    });
});

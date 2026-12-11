import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { FeedPromptPost } from './FeedPromptPost';

const mocks = vi.hoisted(() => ({ canComposePost: true, openPostWithFiles: vi.fn() }));

vi.mock('next-intl', () => ({ useTranslations: () => (key: string) => key }));
vi.mock('@/hooks/useUploadAccept', () => ({ useUploadAccept: () => ({ media: 'image/*' }) }));
vi.mock('@/providers/composer/ComposerContext', () => ({
    useComposer: () => ({ canComposePost: mocks.canComposePost, openPostWithFiles: mocks.openPostWithFiles }),
}));

describe('FeedPromptPost', () => {
    afterEach(() => {
        cleanup();
        mocks.canComposePost = true;
        vi.clearAllMocks();
    });

    it("draws the host's prompt as a post from the event", () => {
        render(<FeedPromptPost author="Maria & Nikos" text="Show us the first dance!" />);
        expect(screen.getByRole('img', { name: 'Maria & Nikos' })).toBeTruthy();
        expect(screen.getByText('Maria & Nikos')).toBeTruthy();
        expect(screen.getByText('Show us the first dance!')).toBeTruthy();
    });

    it('opens the post composer with the photos picked', () => {
        render(<FeedPromptPost author="Maria & Nikos" text="Show us" />);
        const input = document.querySelector('input[type="file"]') as HTMLInputElement;
        const click = vi.spyOn(input, 'click');
        fireEvent.click(screen.getByRole('button', { name: 'addPhoto' }));
        expect(click).toHaveBeenCalledOnce();
        const file = new File(['x'], 'one.jpg', { type: 'image/jpeg' });
        fireEvent.change(input, { target: { files: [file] } });
        expect(mocks.openPostWithFiles).toHaveBeenCalledOnce();
    });

    it("shows nothing to someone who can't post, or without a prompt", () => {
        mocks.canComposePost = false;
        const { container, rerender } = render(<FeedPromptPost author="Maria & Nikos" text="Show us" />);
        expect(container).toBeEmptyDOMElement();
        mocks.canComposePost = true;
        rerender(<FeedPromptPost author="Maria & Nikos" text="  " />);
        expect(container).toBeEmptyDOMElement();
    });
});

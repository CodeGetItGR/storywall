import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import type { FeedPromptEdit } from '@/hooks/useFeedPromptEdit';

import { FeedPromptPost } from './FeedPromptPost';

const mocks = vi.hoisted(() => ({ canComposePost: true, openPostWithFiles: vi.fn() }));

vi.mock('next-intl', () => ({ useTranslations: (namespace: string) => (key: string) => `${namespace}.${key}` }));
vi.mock('@/hooks/useUploadAccept', () => ({ useUploadAccept: () => ({ media: 'image/*' }) }));
vi.mock('@/providers/composer/ComposerContext', () => ({
    useComposer: () => ({ canComposePost: mocks.canComposePost, openPostWithFiles: mocks.openPostWithFiles }),
}));

function editStub(overrides: Partial<FeedPromptEdit> = {}): FeedPromptEdit {
    return {
        slot: null,
        draft: null,
        failed: false,
        saving: false,
        open: vi.fn(),
        cancel: vi.fn(),
        change: vi.fn(),
        keyDown: vi.fn(),
        submit: vi.fn(),
        pick: vi.fn(),
        presets: null,
        ...overrides,
    } as unknown as FeedPromptEdit;
}

describe('FeedPromptPost', () => {
    afterEach(() => {
        cleanup();
        mocks.canComposePost = true;
        vi.clearAllMocks();
    });

    it("draws the host's prompt as a post from the event, with the photo slot and no pencil for a guest", () => {
        render(<FeedPromptPost author="Maria & Nikos" text="Show us the first dance!" edit={null} />);
        expect(screen.getByRole('img', { name: 'Maria & Nikos' })).toBeTruthy();
        expect(screen.getByText('Maria & Nikos')).toBeTruthy();
        expect(screen.getByText('Show us the first dance!')).toBeTruthy();
        expect(screen.getByRole('button', { name: 'FeedEditor.addPhoto' })).toBeTruthy();
        expect(screen.queryByRole('button', { name: 'FeedEditor.edit' })).toBeNull();
    });

    it('opens the post composer with the photos picked', () => {
        render(<FeedPromptPost author="Maria & Nikos" text="Show us" edit={null} />);
        const input = document.querySelector('input[type="file"]') as HTMLInputElement;
        const click = vi.spyOn(input, 'click');
        fireEvent.click(screen.getByRole('button', { name: 'FeedEditor.addPhoto' }));
        expect(click).toHaveBeenCalledOnce();
        const file = new File(['x'], 'one.jpg', { type: 'image/jpeg' });
        fireEvent.change(input, { target: { files: [file] } });
        expect(mocks.openPostWithFiles).toHaveBeenCalledOnce();
    });

    it("shows a guest nothing when they can't post, or without a prompt", () => {
        mocks.canComposePost = false;
        const { container, rerender } = render(<FeedPromptPost author="Maria & Nikos" text="Show us" edit={null} />);
        expect(container).toBeEmptyDOMElement();
        mocks.canComposePost = true;
        rerender(<FeedPromptPost author="Maria & Nikos" text="  " edit={null} />);
        expect(container).toBeEmptyDOMElement();
        rerender(<FeedPromptPost author="Maria & Nikos" text={null} edit={null} />);
        expect(container).toBeEmptyDOMElement();
    });

    it('shows a host without a prompt the question and the pencil, and no photo slot', () => {
        render(<FeedPromptPost author="Maria & Nikos" text={null} edit={editStub()} />);
        expect(screen.getByText('FeedSections.prompt.question')).toBeTruthy();
        expect(screen.getByRole('button', { name: 'FeedEditor.edit' })).toBeTruthy();
        expect(screen.queryByRole('button', { name: 'FeedEditor.addPhoto' })).toBeNull();
    });

    it('opens the edit from the pencil', () => {
        const edit = editStub();
        render(<FeedPromptPost author="Maria & Nikos" text="Show us" edit={edit} />);
        fireEvent.click(screen.getByRole('button', { name: 'FeedEditor.edit' }));
        expect(edit.open).toHaveBeenCalledExactlyOnceWith('prompt');
    });

    it('opens its own place, and keeps the post with no pencil while another place is edited', () => {
        const edit = editStub();
        const { rerender } = render(<FeedPromptPost author="Maria & Nikos" text="Show us" edit={edit} slot="prompt-7" />);
        fireEvent.click(screen.getByRole('button', { name: 'FeedEditor.edit' }));
        expect(edit.open).toHaveBeenCalledExactlyOnceWith('prompt-7');
        rerender(<FeedPromptPost author="Maria & Nikos" text="Show us" edit={editStub({ slot: 'prompt-2', draft: 'abc' })} slot="prompt-7" />);
        expect(screen.getByText('Show us')).toBeTruthy();
        expect(screen.queryByRole('textbox')).toBeNull();
        expect(screen.queryByRole('button', { name: 'FeedEditor.edit' })).toBeNull();
    });

    it('swaps the text and photo slot for the text box while the host edits', () => {
        const edit = editStub({ slot: 'prompt', draft: 'abc' });
        render(<FeedPromptPost author="Maria & Nikos" text="Show us" edit={edit} />);
        expect((screen.getByRole('textbox', { name: 'FeedSections.prompt.question' }) as HTMLTextAreaElement).value).toBe('abc');
        expect(screen.queryByText('Show us')).toBeNull();
        expect(screen.queryByRole('button', { name: 'FeedEditor.addPhoto' })).toBeNull();
        expect(screen.queryByRole('button', { name: 'FeedEditor.edit' })).toBeNull();
        expect(screen.getByRole('button', { name: 'InvitationEditor.save' })).toBeTruthy();
        fireEvent.click(screen.getByRole('button', { name: 'InvitationEditor.cancel' }));
        expect(edit.cancel).toHaveBeenCalledOnce();
        expect(screen.queryByText('FeedLayout.readyTexts.title')).toBeNull();
    });

    it('saves from the form and shows the save error', () => {
        const edit = editStub({ slot: 'prompt', draft: 'abc', failed: true });
        render(<FeedPromptPost author="Maria & Nikos" text="Show us" edit={edit} />);
        expect(screen.getByRole('alert').textContent).toBe('FeedEditor.saveFailed');
        fireEvent.submit(screen.getByRole('button', { name: 'InvitationEditor.save' }).closest('form') as HTMLFormElement);
        expect(edit.submit).toHaveBeenCalledOnce();
    });

    it('puts a ready-made prompt in the box', () => {
        const toggleList = vi.fn();
        const edit = editStub({
            slot: 'prompt',
            draft: '',
            presets: { listOpen: true, texts: [{ id: 't', kind: 'PHOTO_PROMPT', body: 'Η τούρτα' }], loading: false, failed: false, toggleList, retry: vi.fn() },
        });
        render(<FeedPromptPost author="Maria & Nikos" text={null} edit={edit} />);
        fireEvent.click(screen.getByRole('button', { name: 'FeedLayout.readyTexts.title' }));
        expect(toggleList).toHaveBeenCalledOnce();
        fireEvent.click(screen.getByRole('button', { name: 'Η τούρτα' }));
        expect(edit.pick).toHaveBeenCalledWith('Η τούρτα');
    });

    it('offers a retry when the ready-made prompts failed', () => {
        const retry = vi.fn();
        const edit = editStub({ slot: 'prompt', draft: '', presets: { listOpen: true, texts: [], loading: false, failed: true, toggleList: vi.fn(), retry } });
        render(<FeedPromptPost author="Maria & Nikos" text={null} edit={edit} />);
        expect(screen.getByText('FeedLayout.readyTexts.loadFailed')).toBeTruthy();
        fireEvent.click(screen.getByRole('button', { name: 'InvitationEditor.retry' }));
        expect(retry).toHaveBeenCalledOnce();
    });
});

describe('FeedPromptPost text box', () => {
    afterEach(() => {
        cleanup();
        vi.clearAllMocks();
    });

    it('hands its keys to the edit and turns read-only while saving', () => {
        const edit = editStub({ slot: 'prompt', draft: 'abc', saving: true });
        render(<FeedPromptPost author="Maria & Nikos" text="Show us" edit={edit} />);
        const box = screen.getByRole('textbox', { name: 'FeedSections.prompt.question' }) as HTMLTextAreaElement;
        expect(box.readOnly).toBe(true);
        fireEvent.keyDown(box, { key: 'Enter' });
        expect(edit.keyDown).toHaveBeenCalledOnce();
    });

    it('hands the pencil to its callback ref, so focus can come back to it', () => {
        const pencilRef = vi.fn();
        render(<FeedPromptPost author="Maria & Nikos" text="Show us" edit={editStub()} pencilRef={pencilRef} />);
        expect(pencilRef).toHaveBeenCalledWith(screen.getByRole('button', { name: 'FeedEditor.edit' }));
    });
});
